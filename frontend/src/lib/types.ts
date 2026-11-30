export type Role = "user" | "salon_owner" | "admin";
export type FaceShape = "oval" | "round" | "square" | "heart" | "oblong";
export type SkinTone = "very_light" | "light" | "intermediate" | "tan" | "brown" | "dark";
export type SkinType = "dry" | "oily" | "normal" | "combination";
export type Undertone = "warm" | "cool" | "neutral";
export type Category = "lipstick" | "blush" | "eyeshadow" | "eyebrow" | "glasses" | "earrings" | "foundation" | "mascara" | "highlighter" | "lipgloss";

export const FACE_SHAPES: FaceShape[] = ["oval", "round", "square", "heart", "oblong"];
export const SKIN_TONES: SkinTone[] = ["very_light", "light", "intermediate", "tan", "brown", "dark"];
export const SKIN_TYPES: SkinType[] = ["dry", "oily", "normal", "combination"];
export const UNDERTONES: Undertone[] = ["warm", "cool", "neutral"];

export const SKIN_TYPE_LABELS: Record<SkinType, string> = {
  dry: "Dry",
  oily: "Oily",
  normal: "Normal",
  combination: "Combination",
};

export const UNDERTONE_LABELS: Record<Undertone, string> = {
  warm: "Warm",
  cool: "Cool",
  neutral: "Neutral",
};
export const CATEGORIES: Category[] = ["lipstick", "blush", "eyeshadow", "eyebrow", "glasses", "earrings", "foundation", "mascara", "highlighter", "lipgloss"];
export const SERVICE_TYPES = ["hair", "makeup", "nails", "skin", "brows", "bridal", "other"] as const;

export const CATEGORY_LABELS: Record<Category, string> = {
  lipstick: "Lips",
  blush: "Blush",
  eyeshadow: "Eyes",
  eyebrow: "Brows",
  glasses: "Glasses",
  earrings: "Earrings",
  foundation: "Base",
  mascara: "Lashes",
  highlighter: "Glow",
  lipgloss: "Gloss",
};

export const SKIN_TONE_LABELS: Record<SkinTone, string> = {
  very_light: "Very light",
  light: "Light",
  intermediate: "Intermediate",
  tan: "Tan",
  brown: "Brown",
  dark: "Dark",
};

export const SKIN_TONE_SWATCH: Record<SkinTone, string> = {
  very_light: "#F6E1D3",
  light: "#E8C2A6",
  intermediate: "#D2A07A",
  tan: "#B47A50",
  brown: "#8A5432",
  dark: "#4F2E1F",
};

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Product {
  id: number;
  name: string;
  category: Category;
  brand: string | null;
  shade_name: string | null;
  shade_hex: string;
  style: string | null;
  image_url: string | null;
  price: number | null;
  description: string | null;
  is_active: boolean;
}

export interface AppliedItem {
  productId: number;
  category: Category;
  shadeHex: string;
  intensity: number;
  style: string | null;
  name: string;
  shadeName?: string | null;
}

export type AppliedLook = Partial<Record<Category, AppliedItem>>;

export interface LookItem {
  productId: number;
  shadeHex: string;
  intensity: number;
  name: string;
  category: Category;
  style: string | null;
  brand: string | null;
  shadeName: string | null;
  isActive: boolean;
}

export interface Look {
  id: number;
  name: string;
  face_shape: FaceShape | null;
  skin_tone: SkinTone | null;
  snapshot_url: string | null;
  share_token: string | null;
  created_at: string;
  items: LookItem[];
  collection_ids: number[];
  ownerName?: string;
  ownerId?: number | null;
}

export interface Collection {
  id: number;
  name: string;
  look_count: number;
}

export interface Recommendation {
  ruleId: number;
  category: string | null;
  value: string;
  reason: string | null;
  matchedOn: { faceShape: FaceShape | null; skinTone: SkinTone | null };
  product: {
    id: number;
    name: string;
    category: Category;
    brand: string | null;
    shadeHex: string;
    shadeName: string | null;
    style: string | null;
  } | null;
}

export interface Recommendations {
  faceShape: FaceShape | null;
  skinTone: SkinTone | null;
  makeup: Recommendation[];
  accessories: Recommendation[];
  hairstyles: Recommendation[];
}

export interface Service {
  id: number;
  salon_id: number;
  name: string;
  type: (typeof SERVICE_TYPES)[number];
  price: number;
  duration_min: number;
  description: string | null;
  is_active: boolean;
}

export interface PortfolioImage {
  id: number;
  url: string;
  caption: string | null;
}

export interface StaffMember {
  id: number;
  salon_id: number;
  name: string;
  title: string | null;
  bio: string | null;
  photo_url: string | null;
  specialties: string[];
  is_active: boolean;
}

export interface Review {
  id: number;
  user_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
  user_id?: number;
  is_mine?: boolean;
}

export interface Salon {
  id: number;
  owner_id?: number;
  name: string;
  description: string | null;
  address: string | null;
  area: string | null;
  city: string;
  phone: string | null;
  email: string | null;
  cover_url: string | null;
  opening_hours: string | null;
  status: "pending" | "approved" | "suspended";
  starting_price?: number | null;
  service_types?: string[];
  service_count?: number;
  services?: Service[];
  portfolio?: PortfolioImage[];
  staff?: StaffMember[];
  owner_name?: string;
  owner_email?: string;
  avg_rating?: number | null;
  review_count?: number;
  reviews?: Review[];
}

export type AppointmentStatus = "pending" | "confirmed" | "declined" | "rescheduled" | "cancelled";

export interface Appointment {
  id: number;
  salon_id: number;
  service_id: number;
  salon_name: string;
  service_name: string;
  service_price: number;
  duration_min: number;
  user_name: string;
  user_email: string;
  date: string;
  time: string;
  note: string | null;
  status: AppointmentStatus;
  proposed_date: string | null;
  proposed_time: string | null;
  owner_note: string | null;
  created_at: string;
}

export interface Notification {
  id: number;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface FaceAnalysisResult {
  faceShape: FaceShape;
  confidence: number | null;
  top2?: { shape: FaceShape; prob: number }[];
  probabilities?: Record<FaceShape, number>;
  skinTone: SkinTone;
  skinType?: SkinType | null;
  undertone?: Undertone | null;
  ita: number | null;
  isManual: boolean;
  needsConfirmation?: boolean;
}
