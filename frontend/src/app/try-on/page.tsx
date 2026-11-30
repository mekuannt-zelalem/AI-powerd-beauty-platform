import { Suspense } from "react";
import TryOnStudio from "@/components/TryOnStudio";
import { PageHero, PageLoader } from "@/components/ui";

export const metadata = { title: "Virtual Try-On · Beauty AR" };

export default function TryOnPage() {
  return (
    <div className="page max-w-7xl">
      <PageHero
        title="Virtual Try-On"
        subtitle="Foundation, lipstick, gloss, blush, eyeshadow, mascara, highlighter, brows, glasses, earrings — and hair colour — live on your camera. Everything runs on your device."
        image="/images/women-beauty-portrait.jpg"
        imageAlt="Woman wearing makeup"
      />
      <Suspense fallback={<PageLoader />}>
        <TryOnStudio />
      </Suspense>
    </div>
  );
}
