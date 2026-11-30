/**
 * 2D makeup overlay (lips, blush, eyeshadow, brows) anchored to Face Mesh landmarks.
 * Colors are blended with a mix of multiply and normal compositing so both darker and lighter
 * shades read realistically on a wide range of skin tones.
 */
import type { AppliedLook } from "../types";
import type { Point } from "../ai/features";

const LIPS_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
const LIPS_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];

// Brow outlines: upper edge (inner->outer) and lower edge (inner->outer)
const BROWS = [
  { upper: [107, 66, 105, 63, 70], lower: [55, 65, 52, 53, 46] },
  { upper: [336, 296, 334, 293, 300], lower: [285, 295, 282, 283, 276] },
];
// Upper eyelid (inner->outer) paired with the brow lower edge for the crease area.
const EYES = [
  { lid: [133, 173, 157, 158, 159, 160, 161, 246, 33], crease: [55, 65, 52, 53, 46] },
  { lid: [362, 398, 384, 385, 386, 387, 388, 466, 263], crease: [285, 295, 282, 283, 276] },
];
const CHEEKS = [[50, 205, 187], [280, 425, 411]];

export interface MakeupOptions { quality: "high" | "low" }

function pathFrom(ctx: CanvasRenderingContext2D, pts: Point[], idx: number[]) {
  ctx.moveTo(pts[idx[0]].x, pts[idx[0]].y);
  for (let i = 1; i < idx.length; i += 1) ctx.lineTo(pts[idx[i]].x, pts[idx[i]].y);
  ctx.closePath();
}

function smoothPath(ctx: CanvasRenderingContext2D, poly: Point[]) {
  const n = poly.length;
  const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const start = mid(poly[n - 1], poly[0]);
  ctx.moveTo(start.x, start.y);
  for (let i = 0; i < n; i += 1) {
    const m = mid(poly[i], poly[(i + 1) % n]);
    ctx.quadraticCurveTo(poly[i].x, poly[i].y, m.x, m.y);
  }
  ctx.closePath();
}

function fillBlended(
  ctx: CanvasRenderingContext2D,
  draw: () => void,
  color: string,
  alpha: number,
  blurPx: number,
  multiplyShare = 0.55,
) {
  ctx.save();
  if (blurPx > 0) ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
  ctx.fillStyle = color;
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = alpha * multiplyShare;
  ctx.beginPath(); draw(); ctx.fill("evenodd");
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = alpha * (1 - multiplyShare);
  ctx.beginPath(); draw(); ctx.fill("evenodd");
  ctx.restore();
}

function browPolygon(pts: Point[], brow: { upper: number[]; lower: number[] }, style: string | null) {
  const upper = brow.upper.map((i) => ({ ...pts[i] }));
  const lower = brow.lower.map((i) => ({ ...pts[i] }));
  const thickness = Math.hypot(upper[2].x - lower[2].x, upper[2].y - lower[2].y);
  // Direction "up" perpendicular to the brow line.
  const dx = upper[4].x - upper[0].x;
  const dy = upper[4].y - upper[0].y;
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  const centerToUpper = (upper[2].x - lower[2].x) * nx + (upper[2].y - lower[2].y) * ny;
  if (centerToUpper < 0) { nx = -nx; ny = -ny; }
  const shift = (p: Point, k: number) => { p.x += nx * k; p.y += ny * k; };
  if (style === "arched") {
    [0.15, 0.55, 0.45, 0.15].forEach((k, i) => { shift(upper[i + 1], thickness * k); shift(lower[i + 1], thickness * k * 0.8); });
  } else if (style === "straight") {
    const avgU = upper.reduce((s, p) => s + p.x * nx + p.y * ny, 0) / upper.length;
    const avgL = lower.reduce((s, p) => s + p.x * nx + p.y * ny, 0) / lower.length;
    upper.forEach((p, i) => { if (i > 0) shift(p, (avgU - (p.x * nx + p.y * ny)) * 0.7); });
    lower.forEach((p, i) => { if (i > 0) shift(p, (avgL - (p.x * nx + p.y * ny)) * 0.7); });
  } else if (style === "bold") {
    upper.forEach((p) => shift(p, thickness * 0.18));
    lower.forEach((p) => shift(p, -thickness * 0.12));
  }
  return [...upper, ...lower.reverse()];
}

export function drawMakeup(
  ctx: CanvasRenderingContext2D,
  pts: Point[],
  look: AppliedLook,
  { quality }: MakeupOptions,
) {
  const faceW = Math.hypot(pts[454].x - pts[234].x, pts[454].y - pts[234].y);
  const blur = (k: number) => (quality === "high" ? faceW * k : 0);

  const blush = look.blush;
  if (blush) {
    CHEEKS.forEach((ids) => {
      const c = ids.reduce((acc, i) => ({ x: acc.x + pts[i].x / ids.length, y: acc.y + pts[i].y / ids.length }), { x: 0, y: 0 });
      const r = faceW * 0.14;
      ctx.save();
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
      g.addColorStop(0, blush.shadeHex);
      g.addColorStop(1, `${blush.shadeHex}00`);
      ctx.fillStyle = g;
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = 0.45 * blush.intensity;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 0.25 * blush.intensity;
      ctx.fill();
      ctx.restore();
    });
  }

  const shadow = look.eyeshadow;
  if (shadow) {
    EYES.forEach((eye) => {
      const lid = eye.lid.map((i) => pts[i]);
      // Crease line: 45% of the way from the lid to the brow.
      const creaseIdx = [0, 1, 2, 3, 4];
      const crease = creaseIdx.map((k) => {
        const lidP = lid[Math.round((k / 4) * (lid.length - 1))];
        const b = pts[eye.crease[k]];
        return { x: lidP.x + (b.x - lidP.x) * 0.45, y: lidP.y + (b.y - lidP.y) * 0.45 };
      });
      const poly = [...lid, ...crease.reverse()];
      fillBlended(ctx, () => smoothPath(ctx, poly), shadow.shadeHex, 0.7 * shadow.intensity, blur(0.012), 0.6);
    });
  }

  const brow = look.eyebrow;
  if (brow) {
    BROWS.forEach((b) => {
      const poly = browPolygon(pts, b, brow.style);
      fillBlended(ctx, () => smoothPath(ctx, poly), brow.shadeHex, 0.75 * brow.intensity, blur(0.004), 0.7);
    });
  }

  const lips = look.lipstick;
  if (lips) {
    fillBlended(ctx, () => {
      pathFrom(ctx, pts, LIPS_OUTER);
      pathFrom(ctx, pts, LIPS_INNER);
    }, lips.shadeHex, 0.85 * lips.intensity, blur(0.006), 0.5);
  }
}
