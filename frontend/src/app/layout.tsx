import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Beauty AR – Virtual Try-On, Recommendations & Salon Booking",
  description:
    "AI-powered Beauty AR Platform: try makeup, brows, glasses and earrings on your live camera, get recommendations for your face shape and skin tone, and book local salons.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#e11d48" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <AuthProvider>
          <Navbar />
          <main>{children}</main>
          <footer className="mt-12 border-t border-stone-200 bg-white/60 py-6 text-center text-xs text-stone-500">
            <p>
              Beauty AR Platform · Dilla University, Department of Computer Science ·{" "}
              <a className="underline" href="/privacy">Privacy</a>
            </p>
            <p className="mt-1">Camera images are processed on your device and are never uploaded unless you choose to.</p>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
