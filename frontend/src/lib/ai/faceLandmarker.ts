import type { FaceLandmarker as FL } from "@mediapipe/tasks-vision";

const LOCAL_WASM = "/mediapipe/wasm";
const LOCAL_MODEL = "/mediapipe/face_landmarker.task";
const CDN_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";
const CDN_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let instance: Promise<FL> | null = null;

async function exists(url: string) {
  try {
    const r = await fetch(url, { method: "HEAD" });
    return r.ok;
  } catch {
    return false;
  }
}

/** Loads MediaPipe Face Landmarker (BlazeFace + Face Mesh) once; runs fully on-device. */
export function getFaceLandmarker(): Promise<FL> {
  if (instance) return instance;
  instance = (async () => {
    const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
    const localOk = await exists(LOCAL_MODEL);
    const fileset = await FilesetResolver.forVisionTasks(localOk ? LOCAL_WASM : CDN_WASM);
    const options = (delegate: "GPU" | "CPU") => ({
      baseOptions: { modelAssetPath: localOk ? LOCAL_MODEL : CDN_MODEL, delegate },
      runningMode: "VIDEO" as const,
      numFaces: 1,
      outputFacialTransformationMatrixes: true,
      outputFaceBlendshapes: false,
    });
    try {
      return await FaceLandmarker.createFromOptions(fileset, options("GPU"));
    } catch {
      return FaceLandmarker.createFromOptions(fileset, options("CPU"));
    }
  })();
  instance.catch(() => { instance = null; });
  return instance;
}

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
