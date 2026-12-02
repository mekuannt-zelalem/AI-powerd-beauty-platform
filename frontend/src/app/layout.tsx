import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { Sparkles } from "lucide-react";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import Navbar from "@/components/Navbar";
import Onboarding from "@/components/Onboarding";
import { ErrorBoundary } from "@/components/ui";

export const metadata: Metadata = {
  title: "Beauty AR – Virtual Try-On, Recommendations & Salon Booking",
  description:
    "AI-powered Beauty AR Platform: try makeup, brows, glasses and earrings on your live camera, get recommendations for your face shape and skin tone, and book local salons.",
};

const display = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant",
  weight: ["400", "500", "600", "700"],
});
const sans = Jost({
  subsets: ["latin"],
  variable: "--font-jost",
  weight: ["300", "400", "500", "600", "700"],
});

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#260B12" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="min-h-screen font-sans">
        <AuthProvider>
          <Navbar />
          <Onboarding />
          <ErrorBoundary>
            <main>{children}</main>
          </ErrorBoundary>
          <footer className="mt-12 border-t border-rose-100 bg-gradient-to-b from-white to-rose-50/60">
            <div className="page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
                <p className="flex items-center gap-1.5 font-semibold text-rose-700"><Sparkles className="h-4 w-4" /> Beauty AR</p>
                <p className="mt-2 max-w-sm text-sm text-stone-500">
                  Your digital beauty mirror — virtual try-on, AI shade matching and local salon booking, with camera processing that stays on your device.
                </p>
                <p className="mt-3 text-xs text-stone-400">Virtual try-on · Shade matching · Salon booking — privacy-first, on-device AR.</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-stone-800">Explore</p>
                <ul className="mt-2 space-y-1.5 text-sm text-stone-500">
                  <li><Link href="/try-on" className="hover:text-rose-600">Virtual try-on</Link></li>
                  <li><Link href="/analysis" className="hover:text-rose-600">Face analysis</Link></li>
                  <li><Link href="/catalog" className="hover:text-rose-600">Product catalog</Link></li>
                  <li><Link href="/salons" className="hover:text-rose-600">Salon directory</Link></li>
                </ul>
              </div>
              <div>
                <p className="text-sm font-semibold text-stone-800">Trust</p>
                <ul className="mt-2 space-y-1.5 text-sm text-stone-500">
                  <li><Link href="/privacy" className="hover:text-rose-600">Privacy notice</Link></li>
                  <li><Link href="/looks" className="hover:text-rose-600">My looks</Link></li>
                  <li><Link href="/settings" className="hover:text-rose-600">Account settings</Link></li>
                  <li><Link href="/appointments" className="hover:text-rose-600">Appointments</Link></li>
                </ul>
                <p className="mt-4 text-xs text-stone-400">Camera images are processed on your device and never uploaded unless you choose to.</p>
              </div>
            </div>
            <div className="border-t border-rose-100 py-4 text-center text-xs text-stone-400">
              © {new Date().getFullYear()} Beauty AR Platform
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
