import type { AppliedLook, FaceAnalysisResult } from "./types";

const ANALYSIS_KEY = "beautyar_analysis";
const PENDING_LOOK_KEY = "beautyar_pending_look";
const PRIVACY_KEY = "beautyar_privacy_ok";
const ONBOARDING_KEY = "beautyar_onboarded";

const read = <T,>(k: string): T | null => {
  if (typeof window === "undefined") return null;
  try {
    const v = window.sessionStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
};

export const storage = {
  getAnalysis: () => read<FaceAnalysisResult>(ANALYSIS_KEY),
  setAnalysis: (a: FaceAnalysisResult) => window.sessionStorage.setItem(ANALYSIS_KEY, JSON.stringify(a)),
  getPendingLook: () => read<AppliedLook>(PENDING_LOOK_KEY),
  setPendingLook: (l: AppliedLook) => window.sessionStorage.setItem(PENDING_LOOK_KEY, JSON.stringify(l)),
  clearPendingLook: () => window.sessionStorage.removeItem(PENDING_LOOK_KEY),
  privacyAccepted: () => typeof window !== "undefined" && window.localStorage.getItem(PRIVACY_KEY) === "1",
  acceptPrivacy: () => window.localStorage.setItem(PRIVACY_KEY, "1"),
  onboardingDone: () => typeof window !== "undefined" && window.localStorage.getItem(ONBOARDING_KEY) === "1",
  completeOnboarding: () => window.localStorage.setItem(ONBOARDING_KEY, "1"),
};
