"use client";

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { clsx } from "clsx";
import {
  Camera, CameraOff, Download, ImageUp, RotateCcw, Save, ScanFace, ShieldCheck, Sparkles, Trash2,
} from "lucide-react";
import { api, errorMessage, uploadImage } from "@/lib/api";
import { getFaceLandmarker, webglAvailable } from "@/lib/ai/faceLandmarker";
import { loadClassifier, type FaceShapeClassifier } from "@/lib/ai/classifier";
import { FaceAnalyzer, ANALYSIS } from "@/lib/ai/analyzer";
import { toPixels, type Point } from "@/lib/ai/features";
import { drawHairColor, drawMakeup } from "@/lib/ar/makeup";
import type { AccessoryRenderer } from "@/lib/ar/accessories";
import { LOOK_PRESETS, matchPreset, pickLook } from "@/lib/ar/lookPresets";
import { storage } from "@/lib/storage";
import {
  CATEGORIES, CATEGORY_LABELS, SKIN_TONE_LABELS, SKIN_TONE_SWATCH, SKIN_TYPE_LABELS, UNDERTONE_LABELS,
  type AppliedItem, type AppliedLook, type Category,
  type Collection, type FaceAnalysisResult, type Look, type Product,
} from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { Alert, Modal, Spinner, Swatch, titleCase } from "./ui";

type Status = "idle" | "loading" | "running" | "denied" | "error";
type Source = "camera" | "photo";

const ANALYSIS_WIDTH = 320;

const HAIR_COLORS = [
  { name: "Natural black", hex: "#1A1414" },
  { name: "Dark brown", hex: "#3B2A20" },
  { name: "Chestnut", hex: "#6B4226" },
  { name: "Auburn", hex: "#8B3A1E" },
  { name: "Copper", hex: "#B5622F" },
  { name: "Golden blonde", hex: "#D9A441" },
  { name: "Platinum", hex: "#E8DCC8" },
  { name: "Silver grey", hex: "#9AA0A6" },
  { name: "Burgundy", hex: "#6E1423" },
  { name: "Blue black", hex: "#1F2A44" },
];

function itemFromProduct(p: Product, intensity = 0.7): AppliedItem {
  return {
    productId: p.id, category: p.category, shadeHex: p.shade_hex, intensity, style: p.style, name: p.name, shadeName: p.shade_name,
  };
}

export default function TryOnStudio() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useSearchParams();

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const photoCanvasRef = useRef<HTMLCanvasElement>(null);
  const makeupCanvasRef = useRef<HTMLCanvasElement>(null);
  const threeCanvasRef = useRef<HTMLCanvasElement>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const accessoryRef = useRef<AccessoryRenderer | null>(null);
  const landmarkerRef = useRef<Awaited<ReturnType<typeof getFaceLandmarker>> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const lastPtsRef = useRef<{ pts: Point[]; matrix?: ArrayLike<number> } | null>(null);
  const appliedRef = useRef<AppliedLook>({});
  const qualityRef = useRef<"high" | "low">("high");
  const analyzerRef = useRef<FaceAnalyzer | null>(null);
  const sizeRef = useRef({ w: 640, h: 480 });
  const sourceRef = useRef<Source>("camera");

  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState<Category>("lipstick");
  const [applied, setApplied] = useState<AppliedLook>({});
  const [status, setStatus] = useState<Status>("idle");
  const [source, setSource] = useState<Source>("camera");
  const [message, setMessage] = useState<string | null>(null);
  const [faceFound, setFaceFound] = useState(false);
  const [fps, setFps] = useState(0);
  const [quality, setQuality] = useState<"high" | "low">("high");
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisHint, setAnalysisHint] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<FaceAnalysisResult | null>(null);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [compare, setCompare] = useState<{ before: string; after: string } | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [aspect, setAspect] = useState(4 / 3);
  const [magicText, setMagicText] = useState("");
  const [magicMsg, setMagicMsg] = useState<string | null>(null);
  const [hair, setHair] = useState<{ hex: string; name: string; intensity: number } | null>(null);
  const hairRef = useRef(hair);
  const classifierRef = useRef<FaceShapeClassifier | null>(null);

  useEffect(() => { appliedRef.current = applied; }, [applied]);
  useEffect(() => { sourceRef.current = source; }, [source]);
  useEffect(() => { hairRef.current = hair; }, [hair]);

  // ---------- catalog & initial look ----------
  useEffect(() => {
    api<{ products: Product[] }>("/products").then((r) => setProducts(r.products)).catch((e) => setMessage(errorMessage(e)));
    setAnalysis(storage.getAnalysis());
  }, []);

  useEffect(() => {
    if (!products.length) return;
    const byId = new Map(products.map((p) => [p.id, p]));
    const pending = storage.getPendingLook();
    if (pending) {
      setApplied(pending);
      storage.clearPendingLook();
      return;
    }
    const ids = params.get("products");
    if (ids) {
      const look: AppliedLook = {};
      ids.split(",").map(Number).forEach((id) => {
        const p = byId.get(id);
        if (p) look[p.category] = itemFromProduct(p);
      });
      setApplied(look);
      const first = Object.keys(look)[0] as Category | undefined;
      if (first) setCategory(first);
    }
    const lookId = params.get("look");
    const shared = params.get("shared");
    if (lookId || shared) {
      api<{ look: Look }>(shared ? `/looks/shared/${shared}` : `/looks/${lookId}`)
        .then(({ look }) => {
          const next: AppliedLook = {};
          look.items.forEach((it) => {
            next[it.category] = {
              productId: it.productId, category: it.category, shadeHex: it.shadeHex, intensity: Number(it.intensity),
              style: it.style, name: it.name, shadeName: it.shadeName,
            };
          });
          setApplied(next);
        })
        .catch((e) => setMessage(errorMessage(e)));
    }
  }, [products, params]);

  // ---------- rendering ----------
  const renderOverlays = useCallback((pts: Point[] | null, matrix?: ArrayLike<number>) => {
    const canvas = makeupCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (pts) {
        drawMakeup(ctx, pts, appliedRef.current, { quality: qualityRef.current });
        if (hairRef.current) drawHairColor(ctx, pts, hairRef.current.hex, hairRef.current.intensity);
      }
    }
    const acc = accessoryRef.current;
    if (acc) {
      acc.setItems(appliedRef.current.glasses, appliedRef.current.earrings);
      acc.render(pts, matrix);
    }
  }, []);

  const resize = useCallback((w: number, h: number) => {
    sizeRef.current = { w, h };
    setAspect(w / h);
    [makeupCanvasRef.current, photoCanvasRef.current].forEach((c) => {
      if (c) { c.width = w; c.height = h; }
    });
    accessoryRef.current?.setSize(w, h, qualityRef.current === "high" ? Math.min(window.devicePixelRatio, 2) : 1);
  }, []);

  const ensureAccessories = useCallback(async () => {
    if (accessoryRef.current || !threeCanvasRef.current) return;
    if (!webglAvailable()) {
      setMessage("WebGL is not available, so glasses and earrings cannot be shown. Makeup try-on and recommendations still work.");
      return;
    }
    const { AccessoryRenderer: AR } = await import("@/lib/ar/accessories");
    accessoryRef.current = new AR(threeCanvasRef.current);
  }, []);

  const processAnalysis = useCallback((pts: Point[], matrix: ArrayLike<number> | undefined, base: CanvasImageSource) => {
    const analyzer = analyzerRef.current;
    if (!analyzer) return;
    const { w, h } = sizeRef.current;
    const scale = ANALYSIS_WIDTH / w;
    if (!sampleCanvasRef.current) sampleCanvasRef.current = document.createElement("canvas");
    const sc = sampleCanvasRef.current;
    sc.width = ANALYSIS_WIDTH;
    sc.height = Math.round(h * scale);
    const sctx = sc.getContext("2d", { willReadFrequently: true });
    if (!sctx) return;
    sctx.drawImage(base, 0, 0, sc.width, sc.height);
    analyzer.addFrame(pts.map((p) => ({ x: p.x * scale, y: p.y * scale, z: (p.z ?? 0) * scale })), matrix, sctx);
    setAnalysisProgress(analyzer.progress);
    setAnalysisHint(analyzer.lastReject === "pose" ? "Look straight at the camera" : analyzer.lastReject === "lighting" ? "Find better lighting" : null);
  }, []);

  const finishAnalysis = useCallback((minValid?: number) => {
    const analyzer = analyzerRef.current;
    if (!analyzer) return;
    analyzerRef.current = null;
    setAnalyzing(false);
    const res = analyzer.result(minValid);
    if ("error" in res) {
      setMessage(res.error);
      return;
    }
    setAnalysis(res);
    storage.setAnalysis(res);
  }, []);

  const loop = useCallback(() => {
    const video = videoRef.current;
    const lm = landmarkerRef.current;
    let last = performance.now();
    let frames = 0;
    let lowSince = 0;
    let lastFaceState = false;
    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);
      if (!video || !lm || video.readyState < 2) return;
      const now = performance.now();
      const res = lm.detectForVideo(video, now);
      const raw = res.faceLandmarks?.[0];
      const { w, h } = sizeRef.current;
      const pts = raw ? toPixels(raw, w, h) : null;
      const matrix = res.facialTransformationMatrixes?.[0]?.data;
      lastPtsRef.current = pts ? { pts, matrix } : null;
      renderOverlays(pts, matrix);
      if (!!pts !== lastFaceState) { lastFaceState = !!pts; setFaceFound(!!pts); }
      if (pts && analyzerRef.current) {
        processAnalysis(pts, matrix, video);
        if (analyzerRef.current.done) finishAnalysis();
      } else if (analyzerRef.current?.done) {
        finishAnalysis();
      }
      frames += 1;
      if (now - last >= 1000) {
        const f = (frames * 1000) / (now - last);
        setFps(Math.round(f));
        // Adaptive quality: drop blur and pixel ratio if below the 20 FPS target for 2 s (NFR-01).
        if (f < 20 && qualityRef.current === "high") {
          lowSince = lowSince || now;
          if (now - lowSince > 2000) {
            qualityRef.current = "low";
            setQuality("low");
            accessoryRef.current?.setSize(w, h, 1);
          }
        } else lowSince = 0;
        frames = 0;
        last = now;
      }
    };
    tick();
  }, [renderOverlays, processAnalysis, finishAnalysis]);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => () => {
    stopCamera();
    accessoryRef.current?.dispose();
  }, [stopCamera]);

  const loadModels = useCallback(async () => {
    const [lm] = await Promise.all([
      getFaceLandmarker(),
      loadClassifier().then((c) => { classifierRef.current = c; }).catch(() => undefined),
    ]);
    landmarkerRef.current = lm;
    await ensureAccessories();
    return lm;
  }, [ensureAccessories]);

  const startCamera = useCallback(async () => {
    setMessage(null);
    setStatus("loading");
    setSource("camera");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("no-camera"), { name: "NotFoundError" });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      streamRef.current = stream;
      const lm = await loadModels();
      await lm.setOptions({ runningMode: "VIDEO" });
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      resize(video.videoWidth || 640, video.videoHeight || 480);
      setStatus("running");
      loop();
    } catch (e) {
      stopCamera();
      const name = (e as Error).name;
      if (name === "NotAllowedError" || name === "NotFoundError" || name === "OverconstrainedError") {
        setStatus("denied");
        setMessage(name === "NotAllowedError"
          ? "Camera permission was denied. You can upload a photo instead – it is processed only on your device."
          : "No camera was found. You can upload a photo instead – it is processed only on your device.");
      } else {
        setStatus("error");
        setMessage(`The AR engine could not start (${errorMessage(e)}). You can still choose your face shape and skin tone manually to get recommendations.`);
      }
    }
  }, [loadModels, loop, resize, stopCamera]);

  const requestStart = () => {
    if (storage.privacyAccepted()) startCamera();
    else setShowPrivacy(true);
  };

  const onPhoto = async (file: File) => {
    stopCamera();
    setMessage(null);
    setStatus("loading");
    setSource("photo");
    try {
      const lm = await loadModels();
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await img.decode();
      const maxW = 1280;
      const scale = Math.min(1, maxW / img.naturalWidth);
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);
      resize(w, h);
      const pc = photoCanvasRef.current!;
      pc.getContext("2d")!.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(img.src);
      await lm.setOptions({ runningMode: "IMAGE" });
      const res = lm.detect(pc);
      const raw = res.faceLandmarks?.[0];
      const pts = raw ? toPixels(raw, w, h) : null;
      lastPtsRef.current = pts ? { pts, matrix: res.facialTransformationMatrixes?.[0]?.data } : null;
      setFaceFound(!!pts);
      setStatus("running");
      if (!pts) setMessage("No face was found in this photo. Try a clear, front-facing photo with good lighting.");
      renderOverlays(pts, lastPtsRef.current?.matrix);
    } catch (e) {
      setStatus("error");
      setMessage(`The photo could not be processed (${errorMessage(e)}).`);
    }
  };

  // Re-render static photo when the applied look changes.
  useEffect(() => {
    if (source === "photo" && status === "running") {
      renderOverlays(lastPtsRef.current?.pts ?? null, lastPtsRef.current?.matrix);
    }
  }, [applied, source, status, renderOverlays]);

  // ---------- actions ----------
  const startAnalysis = async () => {
    setMessage(null);
    if (!classifierRef.current) {
      try { classifierRef.current = await loadClassifier(); } catch {
        setMessage("The face-shape model could not be loaded. Choose your face shape manually on the analysis page.");
        return;
      }
    }
    if (!lastPtsRef.current) {
      setMessage("No face detected. Make sure your whole face is visible and well lit.");
      return;
    }
    analyzerRef.current = new FaceAnalyzer(classifierRef.current);
    setAnalysisProgress(0);
    setAnalysisHint(null);
    setAnalyzing(true);
    if (sourceRef.current === "photo") {
      processAnalysis(lastPtsRef.current.pts, lastPtsRef.current.matrix, photoCanvasRef.current!);
      finishAnalysis(1);
    }
  };

  const select = (p: Product) => {
    setApplied((prev) => {
      const cur = prev[p.category];
      if (cur?.productId === p.id) {
        const next = { ...prev };
        delete next[p.category];
        return next;
      }
      return { ...prev, [p.category]: itemFromProduct(p, cur?.intensity ?? (p.category === "glasses" || p.category === "earrings" ? 1 : 0.7)) };
    });
  };

  const setIntensity = (v: number) => setApplied((prev) => (prev[category] ? { ...prev, [category]: { ...prev[category]!, intensity: v } } : prev));

  const applyPreset = (presetId: string) => {
    const preset = LOOK_PRESETS.find((p) => p.id === presetId);
    if (!preset || !products.length) return;
    const look = pickLook(preset, products, { skinType: analysis?.skinType, undertone: analysis?.undertone });
    if (!Object.keys(look).length) { setMagicMsg("No matching products in the catalog yet."); return; }
    setApplied(look);
    setCategory(Object.keys(look)[0] as Category);
    setMagicMsg(null);
  };

  const applyMagicText = () => {
    const preset = matchPreset(magicText);
    if (!preset) { setMagicMsg("Try words like “date night”, “bold glam”, “office”, “beach glow” or “bridal”."); return; }
    applyPreset(preset.id);
    setMagicMsg(`Applied “${preset.name}” – tweak any shade below.`);
  };

  const composite = (withMakeup: boolean) => {
    const { w, h } = sizeRef.current;
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const ctx = out.getContext("2d")!;
    if (source === "camera") { ctx.translate(w, 0); ctx.scale(-1, 1); }
    const base = source === "camera" ? videoRef.current : photoCanvasRef.current;
    if (base) ctx.drawImage(base, 0, 0, w, h);
    if (withMakeup && makeupCanvasRef.current) ctx.drawImage(makeupCanvasRef.current, 0, 0, w, h);
    if (withMakeup && threeCanvasRef.current && accessoryRef.current) ctx.drawImage(threeCanvasRef.current, 0, 0, w, h);
    return out.toDataURL("image/jpeg", 0.9);
  };

  const capture = () => {
    const after = composite(true);
    setSnapshot(after);
    setCompare({ before: composite(false), after });
  };

  const appliedItems = Object.values(applied).filter(Boolean) as AppliedItem[];
  const catProducts = products.filter((p) => p.category === category);
  const current = applied[category];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      {/* Stage */}
      <div>
        <div
          ref={stageRef}
          className="relative mx-auto w-full overflow-hidden rounded-2xl bg-mesh-dark shadow-lg"
          style={{ aspectRatio: String(aspect), width: `min(100%, calc(72vh * ${aspect}))` }}
        >
          <div className="absolute inset-0" style={{ transform: source === "camera" ? "scaleX(-1)" : undefined }}>
            <video ref={videoRef} playsInline muted className={clsx("absolute inset-0 h-full w-full object-cover", source !== "camera" && "hidden")} />
            <canvas ref={photoCanvasRef} className={clsx("absolute inset-0 h-full w-full object-cover", source !== "photo" && "hidden")} />
            <canvas ref={makeupCanvasRef} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
            <canvas ref={threeCanvasRef} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
          </div>

          {status !== "running" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-white">
              {status === "loading" ? (
                <><Spinner className="h-8 w-8" /><p className="text-sm">Loading the AR engine… (models run on your device)</p></>
              ) : (
                <>
                  <ScanFace className="h-14 w-14 text-rose-300" />
                  <p className="max-w-sm text-sm text-stone-200">See foundation, lipstick, gloss, blush, eyeshadow, mascara, highlighter, brows, glasses and earrings on your own face in real time.</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button type="button" className="btn-primary" onClick={requestStart}><Camera className="h-4 w-4" /> Start camera</button>
                    <label className="btn-secondary cursor-pointer">
                      <ImageUp className="h-4 w-4" /> Upload photo
                      <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && onPhoto(e.target.files[0])} />
                    </label>
                  </div>
                </>
              )}
            </div>
          )}

          {status === "running" && (
            <>
              <div className="absolute left-3 top-3 flex gap-2 text-xs">
                <span className="chip bg-black/50 text-white backdrop-blur-sm">{source === "camera" ? `${fps} FPS` : "Photo"}</span>
                {quality === "low" && <span className="chip bg-amber-500/90 text-white backdrop-blur-sm">Reduced quality</span>}
                <span className="chip bg-emerald-600/80 text-white backdrop-blur-sm"><ShieldCheck className="mr-1 h-3 w-3" /> On-device</span>
              </div>
              {!faceFound && source === "camera" && (
                <div className="absolute inset-x-0 bottom-20 mx-auto w-fit rounded-full bg-black/60 px-4 py-2 text-sm text-white backdrop-blur-sm animate-pulse">
                  No face detected – face the camera in good, even light
                </div>
              )}
              {analyzing && (
                <div className="absolute inset-x-6 bottom-20 rounded-xl bg-black/60 p-3 text-white backdrop-blur-sm">
                  <p className="mb-2 text-sm">{analysisHint || "Analyzing… hold still and look at the camera"}</p>
                  <div className="h-2 overflow-hidden rounded-full bg-white/20">
                    <div className="h-full bg-rose-400 transition-all duration-300" style={{ width: `${Math.round(analysisProgress * 100)}%` }} />
                  </div>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-3 flex flex-wrap justify-center gap-2 px-2">
                <button type="button" className="btn-secondary bg-white/90 backdrop-blur-sm transition-transform hover:scale-105" onClick={capture}><Camera className="h-4 w-4" /> Capture</button>
                <button type="button" className="btn-primary transition-transform hover:scale-105" onClick={startAnalysis} disabled={analyzing}><ScanFace className="h-4 w-4" /> Analyze my face</button>
                {source === "camera" ? (
                  <button type="button" className="btn-secondary bg-white/90 backdrop-blur-sm transition-transform hover:scale-105" onClick={() => { stopCamera(); setStatus("idle"); }} aria-label="Stop camera"><CameraOff className="h-4 w-4" /></button>
                ) : (
                  <button type="button" className="btn-secondary bg-white/90 backdrop-blur-sm transition-transform hover:scale-105" onClick={() => setStatus("idle")} aria-label="Choose another source"><RotateCcw className="h-4 w-4" /></button>
                )}
              </div>
            </>
          )}
        </div>
        <div className="mt-3 space-y-2">
          {message && <Alert kind={status === "error" || status === "denied" ? "warning" : "info"}>{message}</Alert>}
          {(status === "error" || status === "denied") && (
            <div className="flex flex-wrap gap-2">
              <label className="btn-secondary cursor-pointer">
                <ImageUp className="h-4 w-4" /> Upload a photo
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && onPhoto(e.target.files[0])} />
              </label>
              <Link href="/analysis?manual=1" className="btn-secondary">Choose face shape & skin tone manually</Link>
            </div>
          )}
        </div>

        {analysis && (
          <AnalysisCard
            analysis={analysis}
            onConfirm={(shape) => {
              const next = { ...analysis, faceShape: shape, needsConfirmation: false, isManual: true };
              setAnalysis(next);
              storage.setAnalysis(next);
            }}
          />
        )}
      </div>

      {/* Controls */}
      <aside className="card flex flex-col gap-4 p-4">
        <div className="border-b border-stone-100 pb-4">
          <p className="mb-1 flex items-center gap-1.5 text-sm font-medium"><Sparkles className="h-4 w-4 text-rose-600" /> Magic looks</p>
          <p className="mb-2 text-xs text-stone-500">Describe the occasion or pick a mood – we assemble a full look for you.</p>
          <div className="flex gap-2">
            <input
              className="input flex-1 py-1.5 text-sm"
              placeholder="e.g. date night, office, beach…"
              value={magicText}
              onChange={(e) => setMagicText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && applyMagicText()}
              aria-label="Describe the look you want"
            />
            <button type="button" className="btn-secondary px-3 py-1.5 text-xs transition-transform hover:scale-105" onClick={applyMagicText}>Go</button>
          </div>
          {magicMsg && <p className="mt-1.5 text-xs text-stone-500 transition-opacity">{magicMsg}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {LOOK_PRESETS.map((p) => (
              <button key={p.id} type="button" onClick={() => applyPreset(p.id)} title={p.description} className="chip bg-rose-50 text-rose-700 transition-all hover:bg-rose-100 hover:scale-105 hover:shadow-sm">
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Categories</p>
          <div className="flex gap-1 overflow-x-auto pb-2" role="tablist" aria-label="Product categories">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={category === c}
                onClick={() => setCategory(c)}
                className={clsx(
                  "relative shrink-0 rounded-full px-3 py-1.5 text-sm transition-all",
                  category === c
                    ? "bg-rose-600 text-white shadow-md scale-105"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200 hover:scale-105"
                )}
              >
                {CATEGORY_LABELS[c]}
                {applied[c] && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 animate-pulse" />}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Shades & styles</p>
          {catProducts.length === 0 ? (
            <p className="text-sm text-stone-500">Loading catalog…</p>
          ) : (
            <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto pr-1">
              {catProducts.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => select(p)}
                  className={clsx(
                    "flex items-center gap-3 rounded-xl border px-2.5 py-2 text-left text-sm transition-all",
                    current?.productId === p.id
                      ? "border-rose-500 bg-rose-50 shadow-sm scale-[1.02]"
                      : "border-stone-200 hover:bg-stone-50 hover:scale-[1.01] hover:shadow-sm"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.image_url ? <img src={p.image_url} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover transition-transform hover:scale-110" /> : <Swatch hex={p.shade_hex} size={24} />}
                  <span className="flex-1">
                    <span className="block font-medium">{p.shade_name || p.name}</span>
                    <span className="block text-xs text-stone-500">{p.name}{p.style ? ` · ${titleCase(p.style)}` : ""}{p.brand ? ` · ${p.brand}` : ""}</span>
                  </span>
                  {current?.productId === p.id && <span className="text-rose-600 text-xs font-semibold">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {current && !["glasses", "earrings"].includes(category) && (
          <div className="rounded-lg bg-stone-50 p-3">
            <label htmlFor="intensity" className="mb-1 flex justify-between text-sm font-medium">
              <span>Intensity</span><span className="text-stone-500">{Math.round(current.intensity * 100)}%</span>
            </label>
            <input id="intensity" type="range" min={0.1} max={1} step={0.05} value={current.intensity} onChange={(e) => setIntensity(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
            <div className="mt-1 flex justify-between text-xs text-stone-400">
              <span>Subtle</span>
              <span>Bold</span>
            </div>
          </div>
        )}

        <div className="rounded-lg bg-gradient-to-br from-amber-50 to-rose-50 p-3">
          <p className="mb-1 text-sm font-medium">Hair colour <span className="text-xs font-normal text-stone-400">(approximate preview)</span></p>
          <div className="flex flex-wrap gap-1.5">
            {HAIR_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                title={c.name}
                aria-label={`Hair colour ${c.name}`}
                aria-pressed={hair?.hex === c.hex}
                onClick={() => setHair((prev) => (prev?.hex === c.hex ? null : { hex: c.hex, name: c.name, intensity: prev?.intensity ?? 0.7 }))}
                className={clsx(
                  "h-8 w-8 rounded-full border-2 transition-all",
                  hair?.hex === c.hex ? "scale-125 border-rose-600 shadow-md" : "border-stone-200 hover:border-stone-400 hover:scale-110"
                )}
                style={{ background: c.hex }}
              />
            ))}
          </div>
          {hair && (
            <div className="mt-2">
              <label htmlFor="hair-intensity" className="mb-1 flex justify-between text-xs font-medium">
                <span>{hair.name}</span><span className="text-stone-500">{Math.round(hair.intensity * 100)}%</span>
              </label>
              <input
                id="hair-intensity" type="range" min={0.1} max={1} step={0.05}
                value={hair.intensity}
                onChange={(e) => setHair({ ...hair, intensity: Number(e.target.value) })}
                className="w-full accent-rose-600 cursor-pointer"
              />
            </div>
          )}
        </div>

        <div className="border-t border-stone-100 pt-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium">Current look</p>
            {appliedItems.length > 0 && (
              <button type="button" className="text-xs text-stone-500 hover:text-red-600 transition-colors" onClick={() => setApplied({})}><Trash2 className="mr-1 inline h-3 w-3" />Clear</button>
            )}
          </div>
          {appliedItems.length === 0 ? (
            <p className="text-sm text-stone-500">Pick a shade to start building your look.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {appliedItems.map((i) => (
                <li key={i.category} className="flex items-center gap-2">
                  <Swatch hex={i.shadeHex} size={16} />
                  <span className="text-stone-500">{CATEGORY_LABELS[i.category]}:</span> {i.shadeName || i.name}
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="btn-primary mt-3 w-full transition-transform hover:scale-[1.02]"
            disabled={!appliedItems.length}
            onClick={() => {
              if (!user) {
                storage.setPendingLook(applied);
                router.push(`/login?next=${encodeURIComponent("/try-on")}`);
                return;
              }
              setSaveOpen(true);
            }}
          >
            <Save className="h-4 w-4" /> Save look
          </button>
        </div>
      </aside>

      <PrivacyNotice
        open={showPrivacy}
        onClose={() => setShowPrivacy(false)}
        onAccept={() => { storage.acceptPrivacy(); setShowPrivacy(false); startCamera(); }}
      />

      <Modal open={!!snapshot} onClose={() => { setSnapshot(null); setCompare(null); }} title="Snapshot" wide>
        {compare ? (
          <CompareSlider before={compare.before} after={compare.after} />
        ) : snapshot && <img src={snapshot} alt="Captured look" className="w-full rounded-xl" />}
        <p className="mt-2 text-xs text-stone-500">This image stays on your device unless you download it or attach it when saving a look.</p>
        <div className="mt-3 flex gap-2">
          <a className="btn-primary" href={snapshot || "#"} download="beauty-ar-look.jpg"><Download className="h-4 w-4" /> Download</a>
          <button type="button" className="btn-secondary" disabled={!appliedItems.length} onClick={() => { if (!user) { storage.setPendingLook(applied); router.push("/login?next=/try-on"); } else setSaveOpen(true); }}>
            <Save className="h-4 w-4" /> Save look
          </button>
        </div>
      </Modal>

      <SaveLookModal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        items={appliedItems}
        analysis={analysis}
        snapshot={snapshot}
      />
    </div>
  );
}

function CompareSlider({ before, after }: { before: string; after: string }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="relative select-none overflow-hidden rounded-xl shadow-lg">
      <img src={after} alt="With makeup" className="block w-full" draggable={false} />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={before} alt="Original" className="block w-full" draggable={false} />
      </div>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-lg" style={{ left: `${pos}%`, transform: "translateX(-50%)" }} />
      <div className="pointer-events-none absolute top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-stone-700 shadow-xl ring-4 ring-white/50" style={{ left: `${pos}%` }}>
        <RotateCcw className="h-5 w-5" />
      </div>
      <input
        type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        aria-label="Compare before and after"
      />
      <span className="pointer-events-none absolute left-3 top-3 chip bg-black/60 text-white backdrop-blur-sm">Before</span>
      <span className="pointer-events-none absolute right-3 top-3 chip bg-black/60 text-white backdrop-blur-sm">After</span>
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
        <p className="text-xs text-white/80 bg-black/40 px-2 py-1 rounded-full backdrop-blur-sm">Drag to compare</p>
      </div>
    </div>
  );
}

function PrivacyNotice({ open, onClose, onAccept }: { open: boolean; onClose: () => void; onAccept: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Before we start your camera">
      <div className="space-y-2 text-sm text-stone-700">
        <p className="flex gap-2"><ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" /> Your camera video is processed <strong>only on this device</strong>. Face tracking and analysis run in your browser.</p>
        <p>No camera image is uploaded. If you log in and save a look, only the selected products, shades and intensity (and your face-shape/skin-tone labels, if you choose) are stored.</p>
        <p>A snapshot image is only uploaded if you explicitly attach it when saving. <Link href="/privacy" className="underline">Read the privacy notice</Link>.</p>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onClose}>Not now</button>
        <button type="button" className="btn-primary" onClick={onAccept}>I understand, start camera</button>
      </div>
    </Modal>
  );
}

function AnalysisCard({ analysis, onConfirm }: { analysis: FaceAnalysisResult; onConfirm: (s: FaceAnalysisResult["faceShape"]) => void }) {
  return (
    <div className="card mt-4 p-4 border-2 border-rose-200 bg-gradient-to-br from-rose-50 to-amber-50">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 animate-pulse">
            <ScanFace className="h-6 w-6 text-rose-600" />
          </div>
          <div>
            <p className="text-sm text-stone-500">Your analysis</p>
            <p className="text-lg font-semibold capitalize">
              {analysis.faceShape} face
              {analysis.confidence != null && <span className="ml-2 text-sm font-normal text-stone-500">{Math.round(analysis.confidence * 100)}% confidence</span>}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/analysis" className="btn-primary transition-transform hover:scale-105"><Sparkles className="h-4 w-4" /> See recommendations</Link>
          <Link href="/analysis?manual=1" className="btn-secondary transition-transform hover:scale-105">Correct</Link>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="chip bg-white/80 text-stone-700 border border-stone-200">
          <span className="inline-block h-4 w-4 rounded-full border mr-1" style={{ background: SKIN_TONE_SWATCH[analysis.skinTone] }} />
          {SKIN_TONE_LABELS[analysis.skinTone]} skin tone
        </span>
        {analysis.skinType && <span className="chip bg-rose-50 text-rose-700 border border-rose-200">{SKIN_TYPE_LABELS[analysis.skinType]} skin</span>}
        {analysis.undertone && <span className="chip bg-amber-50 text-amber-700 border border-amber-200">{UNDERTONE_LABELS[analysis.undertone]} undertone</span>}
      </div>
      {analysis.needsConfirmation && analysis.top2 && (
        <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm">
          <p className="mb-2 font-medium">We are not fully sure. Which describes your face better?</p>
          <div className="flex gap-2">
            {analysis.top2.map((t) => (
              <button key={t.shape} type="button" className="btn-secondary capitalize transition-transform hover:scale-105" onClick={() => onConfirm(t.shape)}>
                {t.shape} ({Math.round(t.prob * 100)}%)
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="mt-2 text-xs text-stone-500">Results depend on lighting, camera and pose. You can correct them on the analysis page. Analysis needs about {ANALYSIS.N} clear frames.</p>
    </div>
  );
}

function SaveLookModal({ open, onClose, items, analysis, snapshot }: {
  open: boolean; onClose: () => void; items: AppliedItem[]; analysis: FaceAnalysisResult | null; snapshot: string | null;
}) {
  const [name, setName] = useState("");
  const [collections, setCollections] = useState<Collection[]>([]);
  const [collectionId, setCollectionId] = useState<string>("");
  const [newCollection, setNewCollection] = useState("");
  const [attachSnapshot, setAttachSnapshot] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<Look | null>(null);

  useEffect(() => {
    if (!open) return;
    setSaved(null);
    setError(null);
    setName("");
    setCollectionId("");
    setNewCollection("");
    setAttachSnapshot(false);
    api<{ collections: Collection[] }>("/collections").then((r) => setCollections(r.collections)).catch(() => undefined);
  }, [open]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      let snapshotUrl: string | undefined;
      if (attachSnapshot && snapshot) {
        const blob = await (await fetch(snapshot)).blob();
        snapshotUrl = await uploadImage(blob, "snapshots");
      }
      const { look } = await api<{ look: Look }>("/looks", {
        method: "POST",
        body: {
          name: name || "My look",
          faceShape: analysis?.faceShape ?? null,
          skinTone: analysis?.skinTone ?? null,
          snapshotUrl,
          items: items.map((i) => ({ productId: i.productId, shadeHex: i.shadeHex, intensity: Number(i.intensity.toFixed(2)) })),
          collectionId: collectionId && collectionId !== "new" ? Number(collectionId) : undefined,
          newCollectionName: collectionId === "new" && newCollection ? newCollection : undefined,
        },
      });
      setSaved(look);
    } catch (err) {
      setError(`${errorMessage(err)} Your look is still on screen – you can try again.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Save look">
      {saved ? (
        <div className="space-y-3">
          <Alert kind="success">“{saved.name}” was saved to your looks.</Alert>
          <div className="flex gap-2">
            <Link href="/looks" className="btn-primary transition-transform hover:scale-105">Go to my looks</Link>
            <button type="button" className="btn-secondary transition-transform hover:scale-105" onClick={onClose}>Keep trying on</button>
          </div>
        </div>
      ) : (
        <form onSubmit={save} className="space-y-3">
          <div>
            <label htmlFor="look-name" className="label">Look name</label>
            <input id="look-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Wedding guest" maxLength={120} required />
          </div>
          <div>
            <label htmlFor="look-col" className="label">Collection (optional)</label>
            <select id="look-col" className="input" value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
              <option value="">No collection</option>
              {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              <option value="new">+ New collection…</option>
            </select>
            {collectionId === "new" && (
              <input className="input mt-2" placeholder="Collection name" value={newCollection} onChange={(e) => setNewCollection(e.target.value)} required />
            )}
          </div>
          {snapshot && (
            <label className="flex items-start gap-2 text-sm rounded-lg bg-stone-50 p-2">
              <input type="checkbox" className="mt-1 accent-rose-600" checked={attachSnapshot} onChange={(e) => setAttachSnapshot(e.target.checked)} />
              <span>Attach my snapshot image to this look. <span className="text-stone-500">This uploads the photo to the server.</span></span>
            </label>
          )}
          {analysis && (
            <div className="rounded-lg bg-gradient-to-br from-rose-50 to-amber-50 p-3 text-xs text-stone-600 border border-rose-200">
              <p className="font-medium mb-1">Analysis context</p>
              <p>Face shape: <span className="capitalize font-semibold">{analysis.faceShape}</span> · Skin tone: {SKIN_TONE_LABELS[analysis.skinTone]}</p>
              <p className="text-stone-400 mt-1">Labels only – no images or camera data are stored.</p>
            </div>
          )}
          <p className="text-xs text-stone-500">Saved: {items.length} product(s) with shade and intensity{analysis ? ", plus your face-shape and skin-tone labels" : ""}. No camera images unless attached above.</p>
          <Alert>{error}</Alert>
          <button type="submit" className="btn-primary w-full transition-transform hover:scale-[1.02]" disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save</button>
        </form>
      )}
    </Modal>
  );
}
