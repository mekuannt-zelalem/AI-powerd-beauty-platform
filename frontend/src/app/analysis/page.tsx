"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Glasses, Palette, Save, Scissors, ScanFace, Sparkles } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { storage } from "@/lib/storage";
import {
  FACE_SHAPES, SKIN_TONES, SKIN_TONE_LABELS, SKIN_TONE_SWATCH,
  type FaceAnalysisResult, type FaceShape, type Recommendation, type Recommendations, type SkinTone,
} from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { Alert, EmptyState, PageLoader, Spinner, Swatch, titleCase } from "@/components/ui";

const SHAPE_TIPS: Record<FaceShape, string> = {
  oval: "Length about 1.5× the width with a softly rounded chin – most styles suit you.",
  round: "Length and width nearly equal with soft curves – add height and angles.",
  square: "Strong, angular jaw with similar forehead width – soften with curves.",
  heart: "Wider forehead narrowing to a slim chin – add width near the jaw.",
  oblong: "Face clearly longer than wide – add width and break up length.",
};

function RecList({ title, icon: Icon, items }: { title: string; icon: typeof Palette; items: Recommendation[] }) {
  return (
    <div className="card p-4">
      <h3 className="mb-3 flex items-center gap-2 font-semibold"><Icon className="h-5 w-5 text-rose-600" /> {title}</h3>
      {items.length === 0 ? <p className="text-sm text-stone-500">No suggestions yet.</p> : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r.ruleId} className="flex items-start gap-3">
              {r.product ? <Swatch hex={r.product.shadeHex} size={30} /> : <span className="mt-1 h-7 w-7 shrink-0 rounded-full bg-stone-100" />}
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {r.value}
                  {r.category && r.category !== "hairstyle" && <span className="ml-1 text-xs font-normal capitalize text-stone-500">· {r.category}</span>}
                </p>
                {r.reason && <p className="text-xs text-stone-500">{r.reason}</p>}
                {r.product && <p className="text-xs text-stone-500">{r.product.name} – {r.product.shadeName}{r.product.style ? ` (${titleCase(r.product.style)})` : ""}</p>}
              </div>
              {r.product && <Link href={`/try-on?products=${r.product.id}`} className="btn-secondary px-3 py-1 text-xs">Try on</Link>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AnalysisContent() {
  const params = useSearchParams();
  const { user } = useAuth();
  const [analysis, setAnalysis] = useState<FaceAnalysisResult | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [recs, setRecs] = useState<Recommendations | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [manualShape, setManualShape] = useState<FaceShape>("oval");
  const [manualTone, setManualTone] = useState<SkinTone>("brown");

  useEffect(() => {
    const a = storage.getAnalysis();
    setAnalysis(a);
    if (a) { setManualShape(a.faceShape); setManualTone(a.skinTone); }
    if (!a || params.get("manual")) setEditing(true);
    setLoaded(true);
  }, [params]);

  useEffect(() => {
    if (analysis || !user) return;
    api<{ analysis: { face_shape: FaceShape; skin_tone: SkinTone; confidence: number | null; ita: number | null; is_manual: boolean } | null }>("/analyses/latest")
      .then(({ analysis: a }) => {
        if (!a) return;
        const restored: FaceAnalysisResult = {
          faceShape: a.face_shape, skinTone: a.skin_tone, confidence: a.confidence, ita: a.ita, isManual: a.is_manual,
        };
        setAnalysis(restored);
        setManualShape(restored.faceShape);
        setManualTone(restored.skinTone);
        setEditing(false);
      })
      .catch(() => undefined);
  }, [analysis, user]);

  const fetchRecs = useCallback(async (a: FaceAnalysisResult) => {
    setLoading(true);
    setError(null);
    try {
      setRecs(await api<Recommendations>(`/recommendations?faceShape=${a.faceShape}&skinTone=${a.skinTone}`));
    } catch (e) {
      setError(`${errorMessage(e)}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (analysis) fetchRecs(analysis); }, [analysis, fetchRecs]);

  const applyManual = () => {
    const next: FaceAnalysisResult = {
      ...(analysis || { confidence: null, ita: null }),
      faceShape: manualShape,
      skinTone: manualTone,
      isManual: true,
      needsConfirmation: false,
      confidence: analysis && analysis.faceShape === manualShape ? analysis.confidence : null,
    } as FaceAnalysisResult;
    storage.setAnalysis(next);
    setAnalysis(next);
    setEditing(false);
  };

  const saveToProfile = async () => {
    if (!analysis) return;
    setSavedMsg(null);
    try {
      await api("/analyses", {
        method: "POST",
        body: {
          faceShape: analysis.faceShape,
          skinTone: analysis.skinTone,
          confidence: analysis.confidence,
          ita: analysis.ita != null ? Number(analysis.ita.toFixed(2)) : null,
          isManual: analysis.isManual,
        },
      });
      setSavedMsg("Saved to your profile (labels only – no images).");
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const allProducts = recs ? [...recs.makeup, ...recs.accessories].filter((r) => r.product) : [];
  const bestPerCategory = Object.values(
    Object.fromEntries(allProducts.reverse().map((r) => [r.product!.category, r.product!.id])),
  );

  if (!loaded) return <PageLoader />;

  return (
    <div className="space-y-5">
      {analysis && !editing && (
        <div className="card flex flex-wrap items-center gap-5 p-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-100"><ScanFace className="h-8 w-8 text-rose-600" /></div>
          <div className="flex-1">
            <p className="text-xl font-semibold capitalize">
              {analysis.faceShape} face
              {analysis.confidence != null && <span className="ml-2 text-sm font-normal text-stone-500">{Math.round(analysis.confidence * 100)}% confidence</span>}
            </p>
            <p className="flex items-center gap-2 text-stone-600">
              <span className="inline-block h-4 w-4 rounded-full border" style={{ background: SKIN_TONE_SWATCH[analysis.skinTone] }} />
              {SKIN_TONE_LABELS[analysis.skinTone]} skin tone
              {analysis.ita != null && <span className="text-xs text-stone-400">(ITA {analysis.ita.toFixed(1)}°)</span>}
              {analysis.isManual && <span className="chip bg-stone-100 text-stone-600">manually set</span>}
            </p>
            <p className="mt-1 text-sm text-stone-500">{SHAPE_TIPS[analysis.faceShape]}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>Correct</button>
            {user && <button type="button" className="btn-secondary" onClick={saveToProfile}><Save className="h-4 w-4" /> Save</button>}
            {bestPerCategory.length > 0 && (
              <Link href={`/try-on?products=${bestPerCategory.join(",")}`} className="btn-primary"><Sparkles className="h-4 w-4" /> Try suggestions on</Link>
            )}
          </div>
        </div>
      )}

      {editing && (
        <div className="card space-y-4 p-5">
          <div>
            <h2 className="font-semibold">{analysis ? "Correct your analysis" : "Choose your face shape and skin tone"}</h2>
            <p className="text-sm text-stone-500">
              {analysis ? "If the result does not look right, pick the correct values." : <>Or <Link href="/try-on" className="underline">analyze your face with the camera</Link>.</>}
            </p>
          </div>
          <fieldset>
            <legend className="label">Face shape</legend>
            <div className="flex flex-wrap gap-2">
              {FACE_SHAPES.map((s) => (
                <button type="button" key={s} onClick={() => setManualShape(s)} className={manualShape === s ? "btn-primary capitalize" : "btn-secondary capitalize"} aria-pressed={manualShape === s}>{s}</button>
              ))}
            </div>
            <p className="mt-1 text-xs text-stone-500">{SHAPE_TIPS[manualShape]}</p>
          </fieldset>
          <fieldset>
            <legend className="label">Skin tone</legend>
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((t) => (
                <button type="button" key={t} onClick={() => setManualTone(t)} aria-pressed={manualTone === t} className={manualTone === t ? "btn-primary" : "btn-secondary"}>
                  <span className="h-4 w-4 rounded-full border border-white" style={{ background: SKIN_TONE_SWATCH[t] }} /> {SKIN_TONE_LABELS[t]}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="flex gap-2">
            <button type="button" className="btn-primary" onClick={applyManual}>Show recommendations</button>
            {analysis && <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>Cancel</button>}
          </div>
        </div>
      )}

      <Alert kind="success">{savedMsg}</Alert>
      {error && (
        <Alert>
          {error} <button type="button" className="ml-2 underline" onClick={() => analysis && fetchRecs(analysis)}>Retry</button>
        </Alert>
      )}
      {loading && <div className="flex justify-center py-6 text-rose-600"><Spinner /></div>}
      {recs && !loading && (
        <div className="grid gap-4 md:grid-cols-3">
          <RecList title="Makeup shades" icon={Palette} items={recs.makeup} />
          <RecList title="Accessories" icon={Glasses} items={recs.accessories} />
          <RecList title="Hairstyle ideas" icon={Scissors} items={recs.hairstyles} />
        </div>
      )}
      {!analysis && !editing && <EmptyState title="No analysis yet" />}
      {recs && (
        <p className="text-xs text-stone-500">
          Recommendations are advice based on rules prepared with beauty professionals – you are free to choose any style.
          {recs.hairstyles.length > 0 && <> Ask a <Link className="underline" href="/salons?serviceType=hair">local salon</Link> about these hairstyles.</>}
        </p>
      )}
    </div>
  );
}

export default function AnalysisPage() {
  return (
    <div className="page">
      <h1 className="h1 mb-1">My Face Analysis</h1>
      <p className="mb-5 text-sm text-stone-600">Your face shape and skin tone, and what we recommend for them.</p>
      <Suspense fallback={<PageLoader />}><AnalysisContent /></Suspense>
    </div>
  );
}
