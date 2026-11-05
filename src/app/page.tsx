import { Suspense } from "react";
import { Cursor } from "@/components/chrome/Cursor";
import { CupCompanion } from "@/components/cup/CupCompanion";
import { DepthGauge } from "@/components/chrome/DepthGauge";
import { Header } from "@/components/chrome/Header";
import { Preloader } from "@/components/chrome/Preloader";
import { Sounding } from "@/components/chrome/Sounding";
import { OceanLayer } from "@/components/gl/OceanLayer";
import { Experience } from "@/components/providers/Experience";
import { MotionManager } from "@/components/providers/MotionManager";
import { StickerManager } from "@/components/providers/StickerManager";
import { Abyss } from "@/components/sections/Abyss";
import { Dive } from "@/components/sections/Dive";
import { Midnight } from "@/components/sections/Midnight";
import { Now } from "@/components/sections/Now";
import { Pull } from "@/components/sections/Pull";
import { Return } from "@/components/sections/Return";
import { Shore } from "@/components/sections/Shore";
import { Sunlight } from "@/components/sections/Sunlight";
import { Twilight } from "@/components/sections/Twilight";

/**
 * Each zone sits in its own Suspense boundary so React hydrates them as
 * separate, short tasks instead of one long one (selective hydration).
 * Order matters: Experience boots Lenis before anything else's effects run,
 * and MotionManager comes last so its ScrollTriggers are created after the
 * dive's pin (and measure the pin spacing correctly).
 */
export default function Page() {
  return (
    <>
      <Experience />
      <a href="#pull" className="skip-link mono">
        Skip to content
      </a>
      <Preloader />
      <OceanLayer />
      <Header />
      <DepthGauge />
      <Sounding />
      <CupCompanion />
      <main id="main">
        <Suspense fallback={null}>
          <Now />
        </Suspense>
        <Suspense fallback={null}>
          <Pull />
        </Suspense>
        <Suspense fallback={null}>
          <Shore />
        </Suspense>
        <Suspense fallback={null}>
          <Dive />
        </Suspense>
        <Suspense fallback={null}>
          <Sunlight />
        </Suspense>
        <Suspense fallback={null}>
          <Twilight />
        </Suspense>
        <Suspense fallback={null}>
          <Midnight />
        </Suspense>
        <Suspense fallback={null}>
          <Abyss />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Return />
      </Suspense>
      <div className="grain" aria-hidden="true" />
      <Cursor />
      <StickerManager />
      <MotionManager />
    </>
  );
}
