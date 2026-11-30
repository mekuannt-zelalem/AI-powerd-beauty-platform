/**
 * Landmark-based features F1..F8 (Report Table 3.2). Mirrors ml/beauty_ml/features.py exactly;
 * src/lib/ai/features.test.ts checks both against ml/tests/fixtures/feature_fixture.json.
 */
export interface Point { x: number; y: number; z?: number }

export const IDX = {
  FOREHEAD_TOP: 10,
  CHIN: 152,
  CHEEK_LEFT: 234,
  CHEEK_RIGHT: 454,
  FOREHEAD_LEFT: 54,
  FOREHEAD_RIGHT: 284,
  JAW_LEFT: 172,
  JAW_RIGHT: 397,
  CHIN_LEFT: 176,
  CHIN_RIGHT: 400,
  GLABELLA: 9,
  SUBNASALE: 2,
} as const;

const dist = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);

function angleDeg(v: Point, a: Point, b: Point) {
  const v1x = a.x - v.x;
  const v1y = a.y - v.y;
  const v2x = b.x - v.x;
  const v2y = b.y - v.y;
  const cos = (v1x * v2x + v1y * v2y) / (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y) + 1e-12);
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
}

/** Landmarks must be in a space where x and y share units (pixels, not normalized 0..1). */
export function computeFeatures(pts: Point[]): number[] {
  if (pts.length < 468) throw new Error("Need at least 468 landmarks");
  const faceH = dist(pts[IDX.FOREHEAD_TOP], pts[IDX.CHIN]);
  const cheekW = dist(pts[IDX.CHEEK_LEFT], pts[IDX.CHEEK_RIGHT]);
  const foreW = dist(pts[IDX.FOREHEAD_LEFT], pts[IDX.FOREHEAD_RIGHT]);
  const jawW = dist(pts[IDX.JAW_LEFT], pts[IDX.JAW_RIGHT]);
  const chinW = dist(pts[IDX.CHIN_LEFT], pts[IDX.CHIN_RIGHT]);
  const jawAngle = 0.5 * (
    angleDeg(pts[IDX.JAW_LEFT], pts[IDX.CHEEK_LEFT], pts[IDX.CHIN])
    + angleDeg(pts[IDX.JAW_RIGHT], pts[IDX.CHEEK_RIGHT], pts[IDX.CHIN])
  );
  const lowerH = dist(pts[IDX.SUBNASALE], pts[IDX.CHIN]);
  const foreH = dist(pts[IDX.FOREHEAD_TOP], pts[IDX.GLABELLA]);
  return [
    faceH / cheekW,
    foreW / cheekW,
    jawW / cheekW,
    jawW / foreW,
    chinW / jawW,
    jawAngle,
    lowerH / faceH,
    foreH / faceH,
  ];
}

/** Converts MediaPipe normalized landmarks to pixel space. */
export const toPixels = (lm: Point[], w: number, h: number): Point[] =>
  lm.map((p) => ({ x: p.x * w, y: p.y * h, z: (p.z ?? 0) * w }));
