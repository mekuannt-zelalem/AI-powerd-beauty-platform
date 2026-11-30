import { Suspense } from "react";
import TryOnStudio from "@/components/TryOnStudio";
import { PageLoader } from "@/components/ui";

export const metadata = { title: "Virtual Try-On · Beauty AR" };

export default function TryOnPage() {
  return (
    <div className="page max-w-7xl">
      <h1 className="h1 mb-1">Virtual Try-On</h1>
      <p className="mb-5 text-sm text-stone-600">Choose a category and shade. Tap “Analyze my face” for personalized recommendations.</p>
      <Suspense fallback={<PageLoader />}>
        <TryOnStudio />
      </Suspense>
    </div>
  );
}
