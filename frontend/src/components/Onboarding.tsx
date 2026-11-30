"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, Palette, ScanFace, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { storage } from "@/lib/storage";
import {
  FACE_SHAPES, SKIN_TONES, SKIN_TONE_LABELS, SKIN_TONE_SWATCH,
  type FaceAnalysisResult, type FaceShape, type SkinTone,
} from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { Modal } from "./ui";

const SKIP_PATHS = ["/login", "/register", "/share", "/privacy"];

export default function Onboarding() {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [shape, setShape] = useState<FaceShape | null>(null);
  const [tone, setTone] = useState<SkinTone | null>(null);

  useEffect(() => {
    if (loading || !user || user.role !== "user") return;
    if (SKIP_PATHS.some((p) => pathname.startsWith(p))) return;
    if (!storage.onboardingDone()) setOpen(true);
  }, [loading, user, pathname]);

  const finish = (saveProfile: boolean) => {
    if (saveProfile && shape && tone) {
      const result: FaceAnalysisResult = {
        faceShape: shape, skinTone: tone, confidence: null, ita: null, isManual: true,
      };
      storage.setAnalysis(result);
      api("/analyses", {
        method: "POST",
        body: {
          faceShape: shape, skinTone: tone, confidence: null, ita: null, isManual: true,
        },
      }).catch(() => undefined);
    }
    storage.completeOnboarding();
    setOpen(false);
  };

  if (!open) return null;

  return (
    <Modal open={open} onClose={() => { storage.completeOnboarding(); setOpen(false); }} title="Welcome to Beauty AR" wide>
      {step === 0 && (
        <div className="space-y-4">
          <p className="text-sm text-stone-600">
            Hi {user?.name?.split(" ")[0]}! Here is a 30-second tour of what you can do:
          </p>
          <ul className="space-y-2 text-sm">
            <li className="flex gap-3"><Camera className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" /><span><strong>Virtual try-on</strong> – see makeup, glasses and earrings live on your camera. Nothing is uploaded.</span></li>
            <li className="flex gap-3"><ScanFace className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" /><span><strong>Face analysis</strong> – get shade and style suggestions for your face shape and skin tone.</span></li>
            <li className="flex gap-3"><Palette className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" /><span><strong>Magic looks</strong> – describe an occasion and we build a full look for you.</span></li>
          </ul>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/try-on" className="btn-primary" onClick={() => finish(false)}>Start trying on</Link>
            <button type="button" className="btn-secondary" onClick={() => setStep(1)}>Personalize my picks</button>
            <button type="button" className="btn-ghost" onClick={() => finish(false)}>Skip tour</button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <p className="text-sm text-stone-600">Tell us your skin tone and face shape (optional) so recommendations fit you better. You can change this anytime on the analysis page.</p>
          <fieldset>
            <legend className="label">Skin tone</legend>
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((t) => (
                <button
                  key={t} type="button" onClick={() => setTone(tone === t ? null : t)}
                  aria-pressed={tone === t}
                  className={tone === t ? "btn-primary" : "btn-secondary"}
                >
                  <span className="h-4 w-4 rounded-full border border-white" style={{ background: SKIN_TONE_SWATCH[t] }} /> {SKIN_TONE_LABELS[t]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="label">Face shape</legend>
            <div className="flex flex-wrap gap-2">
              {FACE_SHAPES.map((s) => (
                <button key={s} type="button" onClick={() => setShape(shape === s ? null : s)} aria-pressed={shape === s} className={shape === s ? "btn-primary capitalize" : "btn-secondary capitalize"}>{s}</button>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" className="btn-primary" onClick={() => finish(true)} disabled={!(shape && tone)}>
              <Sparkles className="h-4 w-4" /> Save & continue
            </button>
            <button type="button" className="btn-secondary" onClick={() => finish(false)}>Skip for now</button>
          </div>
          {!(shape && tone) && <p className="text-xs text-stone-400">Pick both to save – or skip and do it later.</p>}
        </div>
      )}
    </Modal>
  );
}
