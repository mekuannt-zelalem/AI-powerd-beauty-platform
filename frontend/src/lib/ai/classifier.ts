/** In-browser face-shape classifier: the exported MLP (8-64-32-5) run with TensorFlow.js. */
import * as tf from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-webgl";
import "@tensorflow/tfjs-backend-cpu";
import type { FaceShape } from "../types";

interface Layer { units: number; activation: "relu" | "softmax"; kernel: number[][]; bias: number[] }
interface ModelJson {
  format: string;
  classes: FaceShape[];
  scaler: { mean: number[]; scale: number[] };
  layers: Layer[];
  testAccuracy?: number;
}

export interface FaceShapeClassifier {
  classes: FaceShape[];
  testAccuracy?: number;
  predict: (features: number[]) => number[];
}

let cached: Promise<FaceShapeClassifier> | null = null;

export function loadClassifier(url = "/models/face_shape_mlp.json"): Promise<FaceShapeClassifier> {
  if (cached) return cached;
  cached = (async () => {
    try {
      await tf.setBackend("webgl");
    } catch {
      await tf.setBackend("cpu");
    }
    await tf.ready();
    const res = await fetch(url);
    if (!res.ok) throw new Error("Face-shape model could not be loaded");
    const m: ModelJson = await res.json();
    if (m.format !== "beauty-ar-mlp-v1") throw new Error("Unsupported model format");
    const mean = tf.tensor1d(m.scaler.mean);
    const scale = tf.tensor1d(m.scaler.scale);
    const weights = m.layers.map((l) => ({
      W: tf.tensor2d(l.kernel),
      b: tf.tensor1d(l.bias),
      activation: l.activation,
    }));
    return {
      classes: m.classes,
      testAccuracy: m.testAccuracy,
      predict(features: number[]) {
        return tf.tidy(() => {
          let h: tf.Tensor2D = tf.div(tf.sub(tf.tensor2d([features]), mean), scale) as tf.Tensor2D;
          weights.forEach((w) => {
            h = tf.add(tf.matMul(h, w.W), w.b) as tf.Tensor2D;
            h = (w.activation === "relu" ? tf.relu(h) : tf.softmax(h)) as tf.Tensor2D;
          });
          return Array.from(h.dataSync());
        });
      },
    };
  })();
  cached.catch(() => { cached = null; });
  return cached;
}
