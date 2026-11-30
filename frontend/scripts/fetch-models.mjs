// Copies the MediaPipe WASM runtime and downloads the Face Landmarker model into public/ so the
// app serves its own AI model files (Report Fig. 4.6). Runs automatically before dev/build.
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const wasmSrc = join(root, "node_modules/@mediapipe/tasks-vision/wasm");
const outDir = join(root, "public/mediapipe");
const wasmOut = join(outDir, "wasm");
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const modelOut = join(outDir, "face_landmarker.task");

mkdirSync(wasmOut, { recursive: true });
for (const f of readdirSync(wasmSrc)) copyFileSync(join(wasmSrc, f), join(wasmOut, f));
console.log("MediaPipe WASM copied to public/mediapipe/wasm");

if (!existsSync(modelOut)) {
  try {
    const res = await fetch(MODEL_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    writeFileSync(modelOut, Buffer.from(await res.arrayBuffer()));
    console.log("Face Landmarker model downloaded");
  } catch (err) {
    console.warn(`Could not download the Face Landmarker model (${err.message}); the app will fall back to the CDN.`);
  }
}
