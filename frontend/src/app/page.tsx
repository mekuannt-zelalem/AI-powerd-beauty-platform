import Link from "next/link";
import { CalendarCheck, Glasses, Palette, ScanFace, ShieldCheck, Sparkles } from "lucide-react";

const features = [
  { icon: Palette, title: "Real-time try-on", text: "Lipstick, blush, eyeshadow and brows follow your face live through the camera." },
  { icon: Glasses, title: "3D glasses & earrings", text: "Frames and earrings anchored to your face as you move your head." },
  { icon: ScanFace, title: "Face-shape & skin-tone AI", text: "An on-device model classifies five face shapes and estimates your skin tone (ITA)." },
  { icon: Sparkles, title: "Personal recommendations", text: "Shades, accessories and hairstyle ideas that suit your face and tone." },
  { icon: CalendarCheck, title: "Local salon booking", text: "Browse salons, portfolios and prices, then send an appointment request." },
  { icon: ShieldCheck, title: "Private by design", text: "Camera images never leave your device unless you choose to share them." },
];

export default function Home() {
  return (
    <div>
      <section className="bg-gradient-to-br from-rose-100 via-white to-amber-50">
        <div className="page grid items-center gap-8 py-14 md:grid-cols-2">
          <div>
            <span className="chip mb-3 bg-rose-100 text-rose-700">AI-Powered Beauty AR Platform</span>
            <h1 className="text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">Your digital beauty mirror</h1>
            <p className="mt-4 max-w-lg text-lg text-stone-600">
              Try makeup, brows, glasses and earrings on your own face, find out what suits your face shape and skin tone,
              and book a local salon – all from your browser.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/try-on" className="btn-primary px-6 py-3 text-base"><ScanFace className="h-5 w-5" /> Start virtual try-on</Link>
              <Link href="/salons" className="btn-secondary px-6 py-3 text-base">Find a salon</Link>
            </div>
            <p className="mt-3 text-xs text-stone-500">No installation. Works on phones and laptops with a camera.</p>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-3xl bg-gradient-to-br from-rose-300 via-rose-400 to-amber-300 shadow-2xl">
            <div className="absolute inset-6 rounded-[2rem] border-2 border-white/60" />
            <div className="absolute left-1/2 top-1/2 h-56 w-40 -translate-x-1/2 -translate-y-1/2 rounded-[45%] border-4 border-dashed border-white/80" />
            <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
              {["#B5162B", "#A4473A", "#7B1E3A", "#5A1F3D", "#C2185B"].map((c) => (
                <span key={c} className="h-8 w-8 rounded-full border-2 border-white shadow" style={{ background: c }} />
              ))}
            </div>
            <p className="absolute left-0 right-0 top-8 text-center text-sm font-medium text-white">Live face tracking · 468 landmarks</p>
          </div>
        </div>
      </section>
      <section className="page">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="card p-5">
              <f.icon className="h-6 w-6 text-rose-600" />
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-stone-600">{f.text}</p>
            </div>
          ))}
        </div>
        <div className="card mt-8 flex flex-col items-center gap-3 p-8 text-center sm:flex-row sm:text-left">
          <div className="flex-1">
            <h2 className="text-xl font-semibold">Own a salon?</h2>
            <p className="text-sm text-stone-600">Create a free profile with your services, prices and portfolio and receive appointment requests online.</p>
          </div>
          <Link href="/register?role=salon_owner" className="btn-primary">Register your salon</Link>
        </div>
      </section>
    </div>
  );
}
