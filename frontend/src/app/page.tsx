/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import {
  ArrowRight, CalendarCheck, Camera, Glasses, Heart, Palette, ScanFace, ShieldCheck,
  Sparkles, Star, Wand2,
} from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/types";

const features = [
  { icon: Palette, title: "Real-time virtual try-on", text: "Foundation, lipstick, gloss, blush, eyeshadow, mascara and highlighter follow your face live through the camera.", gradient: "from-rose-500/20 to-amber-500/20" },
  { icon: Glasses, title: "3D glasses & earrings", text: "Frames and earrings anchored to your face as you move your head.", gradient: "from-sky-500/20 to-indigo-500/20" },
  { icon: ScanFace, title: "Face-shape & skin-tone AI", text: "An on-device model classifies five face shapes and estimates your skin tone (ITA).", gradient: "from-emerald-500/20 to-teal-500/20" },
  { icon: Sparkles, title: "Personal recommendations", text: "Shades, accessories and hairstyle ideas that suit your face and tone.", gradient: "from-amber-500/20 to-yellow-500/20" },
  { icon: CalendarCheck, title: "Local salon booking", text: "Browse salons, portfolios, prices and reviews, then send an appointment request.", gradient: "from-purple-500/20 to-pink-500/20" },
  { icon: ShieldCheck, title: "Private by design", text: "Camera images never leave your device unless you choose to share them.", gradient: "from-rose-600/20 to-red-500/20" },
];

const steps = [
  { n: "01", title: "Allow the camera", text: "Everything runs in your browser. No installs, no uploads — your face stays yours." },
  { n: "02", title: "Pick your look", text: "Tap a shade or frame and watch it appear on your face instantly, with intensity control." },
  { n: "03", title: "Get matched & book", text: "Save looks, get AI recommendations, and book a salon that fits your style." },
];

const CAT_ART: Record<string, string> = {
  lipstick: "from-rose-500 to-red-700",
  blush: "from-pink-300 to-rose-400",
  eyeshadow: "from-violet-500 to-purple-700",
  eyebrow: "from-amber-700 to-stone-800",
  glasses: "from-sky-500 to-indigo-600",
  earrings: "from-yellow-400 to-amber-600",
  foundation: "from-orange-200 to-amber-400",
  mascara: "from-stone-700 to-stone-900",
  highlighter: "from-yellow-200 to-amber-300",
  lipgloss: "from-fuchsia-400 to-pink-600",
};

const lookbook = [
  { title: "Golden Hour Gloss", tag: "Lip gloss", img: "/images/lipstick.jpg", caption: "Warm caramel shine" },
  { title: "Rose Quartz", tag: "Blush + gloss", img: "/images/portrait4.jpg", caption: "Soft pink flush" },
  { title: "Smoky Plum", tag: "Eyeshadow", img: "/images/portrait2.jpg", caption: "Deep evening lid" },
  { title: "Bronzed Glow", tag: "Highlighter", img: "/images/portrait1.jpg", caption: "Cheekbone shimmer" },
  { title: "Classic Red", tag: "Lipstick", img: "/images/portrait3.jpg", caption: "Timeless matte" },
  { title: "Pearl Studs", tag: "Earrings", img: "/images/earrings.jpg", caption: "Everyday elegance" },
];

const gallery = [
  { img: "/images/brushes.jpg", label: "Tools of the trade" },
  { img: "/images/portrait1.jpg", label: "Try before you buy" },
  { img: "/images/salon.jpg", label: "Partner salons" },
  { img: "/images/portrait4.jpg", label: "Real faces, real looks" },
];

const testimonials = [
  { quote: "I tried on six lipsticks in two minutes and booked my salon the same evening. The analysis nailed my face shape.", name: "Hana T.", role: "Registered user" },
  { quote: "Clients arrive already knowing what they want because they tried it on at home. Requests come in with saved looks attached.", name: "Selam O.", role: "Salon owner" },
  { quote: "The privacy notice made me trust it immediately — my camera never leaves my phone.", name: "Meron A.", role: "Student" },
];

const marqueeItems = [
  "Virtual try-on", "AI shade matching", "Face-shape analysis", "Skin-tone estimator",
  "Salon booking", "Saved looks", "On-device privacy", "Real-time AR",
];

function PhoneMockup() {
  return (
    <div className="relative w-full max-w-[240px]">
      <div className="overflow-hidden rounded-[2rem] border-[8px] border-stone-900 bg-stone-900 shadow-2xl">
        <div className="relative aspect-[9/16] overflow-hidden bg-gradient-to-b from-rose-200 via-rose-100 to-amber-100">
          <div className="absolute left-1/2 top-2 h-1 w-12 -translate-x-1/2 rounded-full bg-stone-900/80" />
          <div className="absolute left-2 top-6 flex gap-1">
            <span className="chip bg-black/40 px-1.5 py-0 text-[9px] text-white">60 FPS</span>
            <span className="chip bg-emerald-500/80 px-1.5 py-0 text-[9px] text-white">AI</span>
          </div>
          <svg viewBox="0 0 200 240" className="absolute inset-x-0 top-8 h-[75%] w-full" aria-hidden="true">
            <ellipse cx="100" cy="120" rx="58" ry="76" fill="#f6d7c4" />
            <path d="M76 104 q10 -8 22 -2" stroke="#4a2c1f" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M124 104 q-10 -8 -22 -2" stroke="#4a2c1f" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="84" cy="108" r="4" fill="#3b2318" />
            <circle cx="116" cy="108" r="4" fill="#3b2318" />
            <path d="M100 116 q-4 12 0 18 q4 -6 0 -18" fill="#d99a86" opacity="0.8" />
            <path d="M74 144 q26 16 52 0 q-9 24 -26 24 q-17 0 -26 -24" fill="#b5162b" opacity="0.85" />
            <ellipse cx="62" cy="146" rx="12" ry="7" fill="#f2a7b5" opacity="0.7" />
            <ellipse cx="138" cy="146" rx="12" ry="7" fill="#f2a7b5" opacity="0.7" />
            <path d="M58 52 q42 -20 84 0" stroke="#4a2c1f" strokeWidth="9" fill="none" strokeLinecap="round" opacity="0.85" />
          </svg>
          <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
            <span className="h-8 w-8 rounded-full bg-white/80 shadow" />
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-600 shadow-lg ring-4 ring-white/60">
              <Camera className="h-5 w-5 text-white" />
            </span>
            <span className="h-8 w-8 rounded-full bg-white/80 shadow" />
          </div>
        </div>
      </div>
    </div>
  );
}

function HeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* glow */}
      <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-tr from-rose-500/30 via-gold-300/40 to-amber-200/50 blur-2xl" />
      {/* main photo */}
      <div className="relative z-10 rotate-[-3deg] overflow-hidden rounded-[2rem] shadow-2xl ring-1 ring-black/5 transition-transform duration-700 hover:rotate-0">
        <img src="/images/portrait3.jpg" alt="Woman trying on makeup with Beauty AR" className="aspect-[4/5] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
          <span className="chip bg-white/85 text-stone-700 backdrop-blur">Live try-on</span>
          <span className="chip bg-rose-600/90 text-white backdrop-blur">468 landmarks</span>
        </div>
      </div>
      {/* phone overlapping */}
      <div className="absolute -bottom-8 -right-2 z-20 w-[46%] sm:-right-6">
        <PhoneMockup />
      </div>
      {/* floating chips */}
      <div className="animate-float absolute -left-4 top-8 z-30 hidden rounded-2xl border border-white/60 bg-white/90 px-3 py-2 shadow-lg backdrop-blur sm:block">
        <p className="text-[10px] uppercase tracking-wide text-stone-400">Lipstick</p>
        <p className="flex items-center gap-1.5 text-xs font-semibold"><span className="h-3 w-3 rounded-full bg-[#B5162B]" />Classic Red</p>
      </div>
      <div className="animate-float-slow absolute right-8 top-0 z-30 hidden rounded-2xl border border-white/60 bg-white/90 px-3 py-2 shadow-lg backdrop-blur sm:block" style={{ animationDelay: "1.2s" }}>
        <p className="text-[10px] uppercase tracking-wide text-stone-400">Highlighter</p>
        <p className="flex items-center gap-1.5 text-xs font-semibold"><span className="h-3 w-3 rounded-full bg-[#F4E7CE] ring-1 ring-stone-300" />Pearl Glow</p>
      </div>
      <div className="animate-float absolute bottom-16 left-2 z-30 hidden items-center gap-2 rounded-2xl border border-white/60 bg-white/90 px-3 py-2 shadow-lg backdrop-blur sm:flex" style={{ animationDelay: "2s" }}>
        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
        <p className="text-xs font-semibold">4.9 · community rated</p>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-mesh">
        <div className="page grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-2 lg:py-24">
          <div className="fade-up">
            <span className="eyebrow mb-4"><Sparkles className="mr-1 h-3.5 w-3.5" /> AI-Powered Beauty AR Platform</span>
            <h1 className="text-4xl font-extrabold tracking-tight text-stone-900 sm:text-5xl lg:text-6xl">
              Your face,<br /><span className="text-gradient">beautifully imagined.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-stone-600">
              Try foundation, lipstick, gloss, mascara and more on your live camera. Get shade matches for your
              face shape and skin tone, save your looks, and book a local salon — all in your browser.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/try-on" className="btn-primary px-7 py-3 text-base shadow-lg shadow-rose-600/30"><ScanFace className="h-5 w-5" /> Start virtual try-on</Link>
              <Link href="/salons" className="btn-secondary border-stone-300/80 bg-white/80 px-7 py-3 text-base backdrop-blur">Find a salon <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-stone-500">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Camera stays on your device</span>
              <span className="flex items-center gap-1.5"><Camera className="h-4 w-4 text-emerald-600" /> No installation needed</span>
              <span className="flex items-center gap-1.5"><Heart className="h-4 w-4 text-emerald-600" /> Free to use</span>
            </div>
          </div>
          <div className="fade-up pb-10 sm:pb-14" style={{ animationDelay: "0.15s" }}>
            <HeroArt />
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden border-y border-rose-100 bg-white/70 py-3">
        <div className="animate-marquee flex w-max items-center gap-8">
          {[...marqueeItems, ...marqueeItems].map((t, i) => (
            <span key={i} className="flex items-center gap-8 whitespace-nowrap text-sm font-medium uppercase tracking-[0.2em] text-stone-400">
              {t} <Sparkles className="h-3.5 w-3.5 text-rose-400" />
            </span>
          ))}
        </div>
      </div>

      {/* Stats */}
      <section className="page -mt-2">
        <div className="card grid grid-cols-2 gap-4 p-6 text-center sm:grid-cols-4">
          {[["468", "face landmarks tracked"], ["5", "face shapes classified"], ["10", "product categories"], ["100%", "processing on-device"]].map(([n, l]) => (
            <div key={l}>
              <p className="text-gradient text-3xl font-extrabold sm:text-4xl">{n}</p>
              <p className="mt-1 text-xs text-stone-500 sm:text-sm">{l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="page mt-16">
        <p className="eyebrow mx-auto flex w-fit">Everything in one place</p>
        <h2 className="section-title mt-3">A complete beauty studio in your pocket</h2>
        <p className="section-sub">From virtual try-on to salon booking — designed for how people actually choose beauty products.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <div key={f.title} className="card-lift fade-up group relative overflow-hidden p-5" style={{ animationDelay: `${i * 0.06}s` }}>
              <div className={`absolute inset-0 bg-gradient-to-br ${f.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />
              <div className="relative">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-rose-100 to-amber-100 text-rose-600 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-semibold transition-colors group-hover:text-rose-700">{f.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="page mt-20">
        <p className="eyebrow mx-auto flex w-fit">How it works</p>
        <h2 className="section-title mt-3">Three steps to your best look</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.n} className="card-lift fade-up relative overflow-hidden p-6" style={{ animationDelay: `${i * 0.08}s` }}>
              <span className="absolute -right-3 -top-5 text-7xl font-black text-rose-50">{s.n}</span>
              <h3 className="relative font-semibold">{s.title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-stone-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Photo gallery strip */}
      <section className="page mt-20">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {gallery.map((g, i) => (
            <div key={g.img} className="fade-up group relative aspect-[4/3] overflow-hidden rounded-2xl shadow-sm" style={{ animationDelay: `${i * 0.06}s` }}>
              <img src={g.img} alt={g.label} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-125" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <div className="absolute inset-x-0 bottom-0 p-4 transform translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                <p className="text-sm font-medium text-white drop-shadow">{g.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="page mt-20">
        <p className="eyebrow mx-auto flex w-fit">Try everything</p>
        <h2 className="section-title mt-3">Ten ways to glow</h2>
        <p className="section-sub">Every category renders live on your face — with shade, style and intensity controls.</p>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((c, i) => (
            <Link key={c} href="/try-on" className="card-lift fade-up group relative overflow-hidden" style={{ animationDelay: `${i * 0.04}s` }}>
              <div className={`flex h-24 items-center justify-center bg-gradient-to-br ${CAT_ART[c]} transition-all duration-500 group-hover:scale-110 group-hover:rotate-2`}>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-lg font-bold text-stone-700 shadow transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                  {CATEGORY_LABELS[c][0]}
                </span>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <p className="relative px-3 py-2.5 text-center text-sm font-medium transition-colors group-hover:text-white">{CATEGORY_LABELS[c]}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Lookbook */}
      <section className="page mt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Lookbook</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-stone-900">Looks our community loves</h2>
          </div>
          <Link href="/catalog" className="btn-secondary">Browse catalog <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {lookbook.map((l, i) => (
            <div key={l.title} className="fade-up group relative aspect-[3/4] overflow-hidden rounded-2xl shadow-sm" style={{ animationDelay: `${i * 0.05}s` }}>
              <img src={l.img} alt={l.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-125" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent transition-opacity duration-300 group-hover:from-black/80" />
              <div className="absolute inset-x-0 bottom-0 p-3 transform transition-transform duration-300 group-hover:translate-y-0">
                <p className="chip w-fit bg-white/85 text-[10px] text-stone-700 backdrop-blur transition-colors group-hover:bg-white">{l.tag}</p>
                <p className="mt-1 text-sm font-semibold text-white drop-shadow transition-transform duration-300 group-hover:translate-y-0">{l.title}</p>
                <p className="text-[11px] text-white/80 transition-opacity duration-300 group-hover:opacity-100">{l.caption}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Salons */}
      <section className="page mt-20">
        <div className="bg-mesh-dark relative overflow-hidden rounded-3xl px-6 py-12 text-white sm:px-12">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-rose-500/20 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl" />
          <div className="relative grid items-center gap-8 lg:grid-cols-2">
            <div>
              <p className="chip w-fit bg-white/15 text-white backdrop-blur">Salon booking</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Book the perfect salon in minutes</h2>
              <p className="mt-3 max-w-md text-white/80">
                Browse verified salons with portfolios, transparent prices and real reviews. Send a request and get confirmed, declined or rescheduled — all in one place.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/salons" className="btn bg-white px-6 py-2.5 font-semibold text-rose-700 hover:bg-rose-50"><Wand2 className="h-4 w-4" /> Explore salons</Link>
                <Link href="/register?role=salon_owner" className="btn border border-white/40 px-6 py-2.5 text-white hover:bg-white/10">List your salon</Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="fade-up overflow-hidden rounded-2xl shadow-lg" style={{ animationDelay: "0.1s" }}>
                <img src="/images/salon.jpg" alt="Beauty salon interior" className="aspect-[4/3] w-full object-cover" />
              </div>
              <div className="fade-up overflow-hidden rounded-2xl shadow-lg" style={{ animationDelay: "0.25s" }}>
                <img src="/images/salon2.jpg" alt="Modern salon chairs and mirrors" className="aspect-[4/3] w-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="page mt-20">
        <p className="eyebrow mx-auto flex w-fit">Loved by users</p>
        <h2 className="section-title mt-3">What people say</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <figure key={t.name} className="card-lift fade-up group relative flex flex-col overflow-hidden p-6" style={{ animationDelay: `${i * 0.07}s` }}>
              <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-gradient-to-br from-rose-100 to-amber-100 opacity-50 transition-opacity duration-300 group-hover:opacity-100" />
              <div className="relative">
                <div className="flex gap-0.5 text-amber-400">
                  {[...Array(5)].map((_, s) => <Star key={s} className="h-4 w-4 fill-current transition-transform duration-300 hover:scale-125" />)}
                </div>
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-stone-700">“{t.quote}”</blockquote>
                <figcaption className="mt-4">
                  <p className="text-sm font-semibold transition-colors group-hover:text-rose-700">{t.name}</p>
                  <p className="text-xs text-stone-500">{t.role}</p>
                </figcaption>
              </div>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="page mt-20 pb-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-rose-950 via-rose-900 to-[#2A1B14] px-6 py-14 text-center shadow-2xl shadow-rose-950/30 sm:px-12">
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 20% 30%, #D2A94E 0%, transparent 40%), radial-gradient(circle at 80% 70%, #C1932B 0%, transparent 40%)" }} />
          <div className="relative">
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.3em] text-gold-300">Beauty AR</p>
            <h2 className="font-display text-4xl font-medium tracking-tight text-gold-50 sm:text-5xl">See your best look in 30 seconds</h2>
            <p className="mx-auto mt-3 max-w-xl text-gold-100/80">Open the camera, pick a shade, and let AI do the rest. No sign-up needed to try.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/try-on" className="btn bg-gold-400 px-7 py-3 font-semibold text-rose-950 hover:bg-gold-300"><ScanFace className="h-5 w-5" /> Try it now</Link>
              <Link href="/register" className="btn border border-gold-300/40 px-7 py-3 text-gold-100 hover:bg-white/10">Create free account</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
