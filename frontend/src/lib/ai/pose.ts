/** Head pose (degrees) from MediaPipe's column-major 4x4 facial transformation matrix. */
export interface Pose { yaw: number; pitch: number; roll: number }

export function poseFromMatrix(data: ArrayLike<number> | undefined): Pose {
  if (!data || data.length < 16) return { yaw: 0, pitch: 0, roll: 0 };
  const r = (row: number, col: number) => data[col * 4 + row];
  // Remove scale so rotation extraction is stable.
  const sx = Math.hypot(r(0, 0), r(1, 0), r(2, 0)) || 1;
  const sy = Math.hypot(r(0, 1), r(1, 1), r(2, 1)) || 1;
  const sz = Math.hypot(r(0, 2), r(1, 2), r(2, 2)) || 1;
  const deg = 180 / Math.PI;
  const yaw = Math.asin(Math.max(-1, Math.min(1, -r(2, 0) / sx))) * deg;
  const pitch = Math.atan2(r(2, 1) / sy, r(2, 2) / sz) * deg;
  const roll = Math.atan2(r(1, 0) / sx, r(0, 0) / sx) * deg;
  return { yaw, pitch, roll };
}
