import type { AppliedItem, AppliedLook, Category, Product, SkinType, Undertone } from "@/lib/types";

export interface LookPreset {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  picks: Partial<Record<Category, { keywords?: string[]; intensity?: number }>>;
}

export const LOOK_PRESETS: LookPreset[] = [
  {
    id: "natural",
    name: "Fresh & natural",
    description: "Your everyday, barely-there glow",
    keywords: ["natural", "everyday", "fresh", "minimal", "no makeup", "clean girl", "subtle"],
    picks: {
      foundation: { keywords: ["light", "sheer", "natural", "medium"], intensity: 0.35 },
      mascara: { keywords: ["natural", "brown", "lengthening"], intensity: 0.5 },
      blush: { keywords: ["peach", "pink", "natural"], intensity: 0.4 },
      highlighter: { keywords: ["champagne", "natural", "sheer"], intensity: 0.35 },
      lipgloss: { keywords: ["nude", "pink", "natural"], intensity: 0.6 },
      lipstick: { keywords: ["nude", "pink", "rose"], intensity: 0.5 },
      eyeshadow: { keywords: ["neutral", "bronze", "taupe"], intensity: 0.4 },
      eyebrow: { keywords: ["natural", "soft"], intensity: 0.6 },
    },
  },
  {
    id: "date-night",
    name: "Date night",
    description: "Romantic, warm and a little sultry",
    keywords: ["date", "romantic", "evening", "dinner", "night out", "sultry", "date night"],
    picks: {
      foundation: { keywords: ["medium", "warm", "dewy"], intensity: 0.5 },
      mascara: { intensity: 0.8 },
      eyeshadow: { keywords: ["smoky", "bronze", "warm", "burgundy"], intensity: 0.6 },
      highlighter: { keywords: ["gold", "bronze", "warm"], intensity: 0.55 },
      blush: { keywords: ["rose", "berry", "warm"], intensity: 0.5 },
      lipstick: { keywords: ["red", "berry", "rose", "wine"], intensity: 0.85 },
      lipgloss: { keywords: ["berry", "rose", "shimmer"], intensity: 0.7 },
      eyebrow: { keywords: ["soft", "natural"], intensity: 0.7 },
    },
  },
  {
    id: "bold",
    name: "Bold & dramatic",
    description: "Full glam, strong colour, confident",
    keywords: ["bold", "dramatic", "glam", "party", "statement", "fierce", "club"],
    picks: {
      foundation: { intensity: 0.65 },
      mascara: { intensity: 1 },
      eyeshadow: { keywords: ["smoky", "black", "dark", "bold"], intensity: 0.85 },
      highlighter: { keywords: ["gold", "bronze", "intense"], intensity: 0.8 },
      blush: { intensity: 0.55 },
      lipstick: { keywords: ["red", "plum", "berry", "bold"], intensity: 1 },
      lipgloss: { keywords: ["red", "berry", "shimmer"], intensity: 0.85 },
      eyebrow: { keywords: ["bold", "defined"], intensity: 0.9 },
      glasses: { keywords: ["bold", "cat", "oversized"], intensity: 1 },
    },
  },
  {
    id: "office",
    name: "Office polish",
    description: "Professional and put-together",
    keywords: ["office", "work", "professional", "business", "interview", "formal", "meeting"],
    picks: {
      foundation: { keywords: ["light", "medium", "natural"], intensity: 0.4 },
      mascara: { keywords: ["natural", "brown", "lengthening"], intensity: 0.6 },
      blush: { keywords: ["peach", "pink"], intensity: 0.35 },
      highlighter: { intensity: 0.3 },
      lipgloss: { keywords: ["nude", "pink", "natural"], intensity: 0.55 },
      lipstick: { keywords: ["nude", "rose", "coral"], intensity: 0.6 },
      eyeshadow: { keywords: ["neutral", "taupe", "bronze"], intensity: 0.35 },
      eyebrow: { keywords: ["natural", "soft"], intensity: 0.65 },
      glasses: { keywords: ["classic", "round", "minimal"], intensity: 1 },
    },
  },
  {
    id: "beach",
    name: "Beach glow",
    description: "Sun-kissed, dewy and radiant",
    keywords: ["beach", "summer", "vacation", "glow", "bronze", "sun", "festival", "outdoor"],
    picks: {
      foundation: { keywords: ["dewy", "light", "sheer"], intensity: 0.3 },
      blush: { keywords: ["coral", "peach", "bronze"], intensity: 0.55 },
      highlighter: { keywords: ["gold", "bronze", "sunset", "champagne"], intensity: 0.85 },
      mascara: { intensity: 0.6 },
      lipgloss: { keywords: ["coral", "peach", "nude"], intensity: 0.75 },
      eyeshadow: { keywords: ["bronze", "warm", "gold"], intensity: 0.45 },
      eyebrow: { intensity: 0.5 },
    },
  },
  {
    id: "bridal",
    name: "Bridal",
    description: "Timeless, luminous, photograph-ready",
    keywords: ["bridal", "wedding", "bride", "marriage", "ceremony"],
    picks: {
      foundation: { keywords: ["dewy", "light", "medium"], intensity: 0.55 },
      mascara: { intensity: 0.85 },
      eyeshadow: { keywords: ["neutral", "champagne", "bronze", "rose"], intensity: 0.55 },
      highlighter: { keywords: ["champagne", "pearl", "natural"], intensity: 0.6 },
      blush: { keywords: ["rose", "peach", "pink"], intensity: 0.5 },
      lipgloss: { keywords: ["rose", "nude", "pink", "shimmer"], intensity: 0.8 },
      lipstick: { keywords: ["rose", "nude", "pink", "berry"], intensity: 0.7 },
      eyebrow: { keywords: ["natural", "defined"], intensity: 0.75 },
    },
  },
];

function scoreProduct(p: Product, keywords: string[] = []): number {
  const hay = `${p.name} ${p.shade_name ?? ""} ${p.style ?? ""} ${p.brand ?? ""}`.toLowerCase();
  let score = 0;
  for (const kw of keywords) if (hay.includes(kw.toLowerCase())) score += 2;
  return score;
}

// Extra keywords boosted by the user's skin undertone – warmer/cooler shade families.
const UNDERTONE_KW: Record<Undertone, Partial<Record<Category, string[]>>> = {
  warm: {
    lipstick: ["warm", "gold", "orange", "coral", "peach", "bronze"],
    lipgloss: ["peach", "coral", "warm", "gold"],
    blush: ["peach", "coral", "warm", "apricot"],
    eyeshadow: ["bronze", "gold", "warm", "brown", "copper"],
    highlighter: ["gold", "bronze", "warm"],
  },
  cool: {
    lipstick: ["berry", "plum", "blue", "rose", "wine"],
    lipgloss: ["berry", "rose", "pink", "cool"],
    blush: ["rose", "berry", "pink", "cool"],
    eyeshadow: ["plum", "berry", "smoky", "cool", "silver"],
    highlighter: ["rose", "pearl", "cool", "silver"],
  },
  neutral: {
    lipstick: ["rose", "nude", "mauve"],
    lipgloss: ["rose", "nude", "pink"],
    blush: ["rose", "pink", "mauve"],
    eyeshadow: ["neutral", "rose", "bronze", "taupe"],
    highlighter: ["champagne", "natural", "pearl"],
  },
};

// Extra keywords boosted by skin type – texture matters as much as shade.
const SKIN_TYPE_KW: Record<SkinType, Partial<Record<Category, string[]>>> = {
  oily: {
    foundation: ["matte", "oil-free", "long-wear", "powder"],
    lipstick: ["matte", "long-wear"],
    eyeshadow: ["matte"],
    blush: ["powder", "matte"],
  },
  dry: {
    foundation: ["hydrating", "dewy", "cream", "satin"],
    lipstick: ["cream", "hydrating", "satin", "gloss"],
    blush: ["cream", "liquid", "dewy"],
    lipgloss: ["hydrating", "cream"],
  },
  combination: {
    foundation: ["semi-matte", "natural", "balanced"],
    lipstick: ["satin", "cream"],
  },
  normal: {},
};

export interface BeautyProfile {
  skinType?: SkinType | null;
  undertone?: Undertone | null;
}

/** Pick the best product per requested category for a preset, biased by skin profile. */
export function pickLook(preset: LookPreset, products: Product[], profile?: BeautyProfile): AppliedLook {
  const look: AppliedLook = {};
  for (const [cat, spec] of Object.entries(preset.picks) as [Category, { keywords?: string[]; intensity?: number }][]) {
    const candidates = products.filter((p) => p.category === cat && p.is_active);
    if (!candidates.length) continue;
    const keywords = [
      ...(spec.keywords ?? []),
      ...(profile?.undertone ? UNDERTONE_KW[profile.undertone][cat] ?? [] : []),
      ...(profile?.skinType ? SKIN_TYPE_KW[profile.skinType][cat] ?? [] : []),
    ];
    const best = [...candidates].sort((a, b) => scoreProduct(b, keywords) - scoreProduct(a, keywords))[0];
    const item: AppliedItem = {
      productId: best.id,
      category: best.category,
      shadeHex: best.shade_hex,
      intensity: spec.intensity ?? 0.7,
      style: best.style,
      name: best.name,
      shadeName: best.shade_name,
    };
    look[cat] = item;
  }
  return look;
}

/** Match free-text description to the closest preset by keyword overlap. */
export function matchPreset(text: string): LookPreset | null {
  const t = text.toLowerCase();
  let best: LookPreset | null = null;
  let bestScore = 0;
  for (const p of LOOK_PRESETS) {
    const score = p.keywords.reduce((n, kw) => n + (t.includes(kw) ? 1 : 0), 0);
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return bestScore > 0 ? best : null;
}
