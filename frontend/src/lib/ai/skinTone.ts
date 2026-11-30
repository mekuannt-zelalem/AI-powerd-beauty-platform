/** ITA-based skin-tone estimation (Report 3.2.1). Mirrors ml/beauty_ml/skin_tone.py. */
import type { SkinTone } from "../types";

const THRESHOLDS: [number, SkinTone][] = [
  [55, "very_light"], [41, "light"], [28, "intermediate"], [10, "tan"], [-30, "brown"],
];

export function itaGroup(ita: number): SkinTone {
  for (const [bound, name] of THRESHOLDS) if (ita > bound) return name;
  return "dark";
}

export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const lin = (c: number) => {
    const v = c / 255;
    return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
  };
  const R = lin(r);
  const G = lin(g);
  const B = lin(b);
  const x = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
  const y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export const itaFromLab = (L: number, b: number) => (Math.atan2(L - 50, b) * 180) / Math.PI;

const median = (arr: number[]) => {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Per-channel gains from the gray-world assumption over a whole frame. */
export function grayWorldGains(data: Uint8ClampedArray): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i < data.length; i += 16) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    n += 1;
  }
  r /= n; g /= n; b /= n;
  const avg = (r + g + b) / 3;
  // Clamp gains so strongly colored scenes do not distort the skin estimate too much.
  const clamp = (v: number) => Math.min(1.1, Math.max(0.9, v));
  return [clamp(avg / Math.max(r, 1)), clamp(avg / Math.max(g, 1)), clamp(avg / Math.max(b, 1))];
}

export function estimateFromPixels(
  pixels: [number, number, number][],
  gains: [number, number, number] = [1, 1, 1],
): { ita: number; group: SkinTone; meanL: number } {
  const Ls: number[] = [];
  const bs: number[] = [];
  for (const [r, g, b] of pixels) {
    const [L, , bb] = rgbToLab(
      Math.min(255, r * gains[0]),
      Math.min(255, g * gains[1]),
      Math.min(255, b * gains[2]),
    );
    Ls.push(L);
    bs.push(bb);
  }
  const L = median(Ls);
  const ita = itaFromLab(L, median(bs));
  return { ita, group: itaGroup(ita), meanL: L };
}
