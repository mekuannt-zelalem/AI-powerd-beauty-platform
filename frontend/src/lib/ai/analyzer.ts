/**
 * Face analysis procedure (Report Fig. 4.11): collect N valid frames, classify each, average the
 * probabilities, take the median ITA, and ask for confirmation when confidence is low.
 */
import type { FaceShape, FaceAnalysisResult } from "../types";
import { computeFeatures, type Point } from "./features";
import { estimateFromPixels, grayWorldGains, itaGroup } from "./skinTone";
import { poseFromMatrix } from "./pose";
import type { FaceShapeClassifier } from "./classifier";

export const ANALYSIS = {
  N: 15,
  MIN_VALID: 8,
  TIMEOUT_MS: 8000,
  MAX_POSE_DEG: 20,
  MIN_L: 22,
  MAX_L: 92,
  CONFIDENCE_THRESHOLD: 0.55,
};

const SKIN_POINTS = [50, 280, 101, 330, 205, 425, 151, 108, 337];

export type RejectReason = "pose" | "lighting" | null;

interface Sample { probs: number[]; ita: number }

/** Samples skin pixels around cheek/forehead landmarks from a downscaled frame. */
export function sampleSkin(ctx: CanvasRenderingContext2D, pts: Point[], faceWidth: number) {
  const { width, height } = ctx.canvas;
  const frame = ctx.getImageData(0, 0, width, height).data;
  const gains = grayWorldGains(frame);
  const r = Math.max(2, Math.round(faceWidth * 0.025));
  const pixels: [number, number, number][] = [];
  for (const idx of SKIN_POINTS) {
    const cx = Math.round(pts[idx].x);
    const cy = Math.round(pts[idx].y);
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && y >= 0 && x < width && y < height) {
          const o = (y * width + x) * 4;
          pixels.push([frame[o], frame[o + 1], frame[o + 2]]);
        }
      }
    }
  }
  return { pixels, gains };
}

export class FaceAnalyzer {
  private samples: Sample[] = [];

  private started = performance.now();

  lastReject: RejectReason = null;

  constructor(private classifier: FaceShapeClassifier) {}

  get progress() { return this.samples.length / ANALYSIS.N; }

  get done() {
    return this.samples.length >= ANALYSIS.N || performance.now() - this.started > ANALYSIS.TIMEOUT_MS;
  }

  /**
   * @param pts landmarks in the pixel space of `ctx` (downscaled frame)
   * @param matrix MediaPipe facial transformation matrix data
   */
  addFrame(pts: Point[], matrix: ArrayLike<number> | undefined, ctx: CanvasRenderingContext2D) {
    const pose = poseFromMatrix(matrix);
    if (Math.abs(pose.yaw) > ANALYSIS.MAX_POSE_DEG || Math.abs(pose.pitch) > ANALYSIS.MAX_POSE_DEG) {
      this.lastReject = "pose";
      return;
    }
    const faceWidth = Math.hypot(pts[454].x - pts[234].x, pts[454].y - pts[234].y);
    const { pixels, gains } = sampleSkin(ctx, pts, faceWidth);
    if (!pixels.length) return;
    const tone = estimateFromPixels(pixels, gains);
    if (tone.meanL < ANALYSIS.MIN_L || tone.meanL > ANALYSIS.MAX_L) {
      this.lastReject = "lighting";
      return;
    }
    this.lastReject = null;
    this.samples.push({ probs: this.classifier.predict(computeFeatures(pts)), ita: tone.ita });
  }

  /** @param minValid lower for single photos, where only one sample is available */
  result(minValid = ANALYSIS.MIN_VALID): FaceAnalysisResult | { error: string } {
    if (this.samples.length < minValid) {
      return {
        error: this.lastReject === "lighting"
          ? "The lighting is too dark or too bright. Face a window or lamp and try again."
          : "Keep your face straight towards the camera and hold still, then try again.",
      };
    }
    return summarize(this.samples, this.classifier.classes);
  }
}

export function summarize(samples: Sample[], classes: FaceShape[]): FaceAnalysisResult {
  const k = classes.length;
  const mean = new Array(k).fill(0);
  samples.forEach((s) => s.probs.forEach((p, i) => { mean[i] += p / samples.length; }));
  const order = mean.map((p, i) => ({ shape: classes[i], prob: p })).sort((a, b) => b.prob - a.prob);
  const itas = samples.map((s) => s.ita).sort((a, b) => a - b);
  const mid = Math.floor(itas.length / 2);
  const ita = itas.length % 2 ? itas[mid] : (itas[mid - 1] + itas[mid]) / 2;
  return {
    faceShape: order[0].shape,
    confidence: order[0].prob,
    top2: order.slice(0, 2),
    probabilities: Object.fromEntries(order.map((o) => [o.shape, o.prob])) as Record<FaceShape, number>,
    skinTone: itaGroup(ita),
    ita,
    isManual: false,
    needsConfirmation: order[0].prob < ANALYSIS.CONFIDENCE_THRESHOLD,
  };
}
