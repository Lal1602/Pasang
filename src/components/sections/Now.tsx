import { now } from "@/content/copy";
import { BadgeSticker } from "../stickers/shapes";
import { MoonSticker, TideTicket } from "../stickers/LiveStickers";
import { Sticker } from "../stickers/Sticker";
import { TimeDial } from "../ui/TimeDial";
import { CelestialAstrolabe } from "./now/CelestialAstrolabe";
import { HeroAtmosphereCanvas } from "./now/HeroAtmosphereCanvas";
import { HeroParallaxRig } from "./now/HeroParallaxRig";
import { HeroAstroLine, HeroDate, HeroReadout } from "./now/HeroReadout";
import { HeroTimePresets } from "./now/HeroTimePresets";
import { HeroTitle } from "./now/HeroTitle";
import { ScrollCue } from "./now/ScrollCue";

/** 01 · Sekarang — the sea as it is at the visitor's hour. */
export function Now() {
  return (
    <section
      id="now"
      className="zone hero relative flex min-h-[640px] flex-col overflow-hidden text-[var(--sky-ink)] h-svh"
      suppressHydrationWarning
      data-depth-from="0"
      data-depth-to="0"
      data-zone="Sekarang"
      data-zone-en="Now"
      data-theme="dark"
    >
      <div className="hero-fallback absolute inset-0 -z-10" aria-hidden="true" />

      {/* Background celestial-tidal astrolabe dome framing the wordmark */}
      <CelestialAstrolabe />

      {/* Foreground living atmospheric canvas: sea mist veil, gliding seabirds, wind wisps & bioluminescence */}
      <HeroAtmosphereCanvas />

      {/* Multi-plane GSAP quickTo parallax rig for hero artifacts */}
      <HeroParallaxRig />

      {/* Top editorial band: issue telemetry (left) + lede & daypart presets (right) */}
      <div className="wrap grid-12 pointer-events-none relative z-10 pt-[clamp(4.5rem,9.5svh,7.75rem)]">
        <div className="pointer-events-auto col-span-12 flex flex-col gap-2.5 md:col-span-5" data-hero-fade="">
          <p className="mono flex items-center gap-3">
            <span className="inline-block h-px w-8 bg-current opacity-60" />
            {now.eyebrow}
          </p>
          <p className="mono opacity-75">
            {now.issue} · <HeroDate />
          </p>
          <p className="mono text-[0.625rem] opacity-60">
            <HeroAstroLine />
          </p>
        </div>
        <div className="pointer-events-auto col-span-12 mt-4 max-w-[31rem] md:col-span-5 md:col-start-8 md:mt-0" data-hero-fade="">
          <p className="lede hero-lede">{now.lede}</p>
          <HeroTimePresets />
        </div>
      </div>

      {/* Centre stage: horizon-straddling Pasang wordmark + 3 curated Almanac artifacts */}
      <div className="wrap pointer-events-none relative z-[4] flex flex-1 items-center pb-[clamp(1.25rem,7svh,6.5rem)]">
        <div className="relative mx-auto">
          <HeroTitle />

          {/* Almanac circular stamp (left flank, foreground parallax plane) */}
          <div className="pointer-events-none absolute -left-[4%] top-[12%] hidden sm:block" data-hero-depth="0.65" data-hero-artifact="">
            <Sticker className="pointer-events-auto" style={{ position: "relative" }} size="clamp(4rem,6.8vw,6.2rem)" rotate={-11}>
              <BadgeSticker id="badge-hero" text="Pasang · a living almanac · est. 2026 · " />
            </Sticker>
          </div>

          {/* Crisp lunar phase emblem (right flank, balanced clear of the sky moon) */}
          <div className="pointer-events-none absolute -right-[5%] top-[2%] sm:-right-[9%] sm:top-[6%]" data-hero-depth="0.85" data-hero-artifact="">
            <Sticker className="pointer-events-auto" style={{ position: "relative" }} size="clamp(3.6rem,7.2vw,6.8rem)" rotate={7} bob={6.2}>
              <MoonSticker />
            </Sticker>
          </div>
        </div>
      </div>

      {/* Bottom oceanographic readout bar, tide ticket, synced time dial & dive buoy */}
      <div className="wrap pointer-events-none relative z-10 pb-[clamp(3.5rem,calc(4.2vw+1.75rem),5.75rem)] text-[var(--color-shell)]">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between" data-hero-fade="">
          <div className="pointer-events-auto flex flex-col gap-2.5">
            <HeroReadout />
            <p className="mono opacity-70">{now.estimate}</p>
          </div>
          <div className="pointer-events-auto flex items-end justify-between gap-6 md:justify-end">
            <TimeDial />
            <ScrollCue label={now.scroll} />
          </div>
        </div>

        {/* Torn-off live tide table ticket (3rd curated Almanac artifact) */}
        <div className="pointer-events-none absolute right-[17%] -top-[52%] hidden lg:block" data-hero-depth="1.05" data-hero-artifact="">
          <Sticker className="pointer-events-auto" style={{ position: "relative" }} size="9.25rem" rotate={-5}>
            <TideTicket />
          </Sticker>
        </div>
      </div>
    </section>
  );
}
