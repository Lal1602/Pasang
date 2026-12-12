import { now } from "@/content/copy";
import { BubblesSticker, BadgeSticker, Gulls } from "../stickers/shapes";
import { MoonSticker, TideTicket } from "../stickers/LiveStickers";
import { Sticker } from "../stickers/Sticker";
import { TimeDial } from "../ui/TimeDial";
import { HeroDate, HeroReadout } from "./now/HeroReadout";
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
      data-theme="light"
    >
      <div className="hero-fallback absolute inset-0 -z-10" aria-hidden="true" />

      <div className="wrap grid-12 relative pt-[clamp(4.5rem,10svh,8.5rem)]">
        <div className="col-span-12 flex flex-col gap-3 md:col-span-5" data-hero-fade="">
          <p className="mono flex items-center gap-3">
            <span className="inline-block h-px w-8 bg-current opacity-60" />
            {now.eyebrow}
          </p>
          <p className="mono opacity-70">
            {now.issue} · <HeroDate />
          </p>
        </div>
        <p className="lede col-span-12 mt-5 max-w-[30rem] md:col-span-5 md:col-start-8 md:mt-0">
          {now.lede}
        </p>
      </div>

      <div className="wrap relative flex flex-1 items-center pb-[clamp(1.5rem,8svh,7.5rem)]">
        <div className="relative mx-auto">
          <HeroTitle />
          <Sticker className="-right-[2%] -top-[70%] sm:-top-[18%] md:-right-[6%]" size="clamp(4rem,9vw,8.5rem)" rotate={8} bob={6}>
            <MoonSticker />
          </Sticker>
          <Sticker className="-left-[3%] top-[2%] hidden sm:block" size="clamp(4rem,7vw,6.5rem)" rotate={-12}>
            <BadgeSticker id="badge-hero" text="Pasang · a living almanac · est. 2026 · " />
          </Sticker>
          <div className="pointer-events-none absolute -top-[42%] left-[38%] w-[clamp(4rem,9vw,8rem)] opacity-70" aria-hidden="true">
            <Gulls />
          </div>
        </div>
      </div>

      <div className="wrap relative pb-[clamp(3.75rem,calc(4.5vw+2rem),6.25rem)] text-[var(--color-shell)]">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between" data-hero-fade="">
          <div className="flex flex-col gap-3">
            <HeroReadout />
            <p className="mono opacity-70">{now.estimate}</p>
          </div>
          <div className="flex items-end justify-between gap-6 md:justify-end">
            <TimeDial />
            <ScrollCue label={now.scroll} />
          </div>
        </div>
        <Sticker className="right-[18%] -top-[42%] hidden lg:block" size="9.5rem" rotate={-6}>
          <TideTicket />
        </Sticker>
        <Sticker className="left-[46%] -top-[30%] hidden md:block" size="4.2rem" rotate={10} bob={4.5} bobDelay={1}>
          <BubblesSticker />
        </Sticker>
      </div>
    </section>
  );
}
