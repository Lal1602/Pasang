import { Suspense } from "react";
import { shore, zones } from "@/content/copy";
import { FishSticker, SunSticker } from "../stickers/shapes";
import { Sticker } from "../stickers/Sticker";
import { ErodeText } from "../ui/ErodeText";
import { Reveal, ZoneLabel } from "../ui/text";
import { CupSign } from "../cup/CupSign";
import { Footprints } from "./shore/Footprints";
import { Surf } from "./shore/Surf";
import { TideBands } from "./shore/TideBands";
import { TidePool } from "./shore/TidePool";

/** 03 · Pantai — the strip of the planet that is sea half the time. */
export function Shore() {
  const z = zones[2];
  return (
    <section
      id="shore"
      className="zone relative bg-[var(--color-sand)] pb-[clamp(6rem,14vw,12rem)] pt-[calc(clamp(6.5rem,17svh,10.5rem)+clamp(4.5rem,8vw,7rem))] text-[var(--color-ink)]"
      suppressHydrationWarning
      data-depth-from="0"
      data-depth-to="0"
      data-zone={z.id_name}
      data-zone-en={z.en}
      data-theme="light"
      data-sea-band=""
    >
      {/* The sea, its wavy top edge included, is drawn by Surf. */}
      <Footprints />
      <Surf />

      <div className="wrap grid-12 pointer-events-none relative gap-y-12 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <div className="col-span-12 flex flex-col gap-8 lg:col-span-10 lg:col-start-2">
          <div className="flex items-center justify-between gap-6">
            <ZoneLabel index={3} id={z.id_name} en={z.en} depth={z.depth} />
            <p className="mono hidden opacity-70 md:block">{shore.footprintsHint} ↘</p>
          </div>
          <p className="mono opacity-70">{shore.kicker}</p>
          <h2 className="display relative text-[clamp(2.8rem,1.4rem+6vw,8.5rem)] leading-[0.92]" data-fade="">
            <ErodeText text={shore.title[0]} as="span" className="block" />
            <ErodeText text={shore.title[1]} as="span" className="display-italic block pl-[8vw]" />
          </h2>
        </div>

        <div className="col-span-12 md:col-span-5 lg:col-span-4 lg:col-start-2">
          <Reveal className="lede text-[var(--color-ink-soft)]">{shore.body}</Reveal>
        </div>
        <div className="pointer-events-auto col-span-12 md:col-span-7 lg:col-span-6 lg:col-start-6">
          <TideBands />
        </div>

        <div className="pointer-events-auto relative col-span-12 mt-8 lg:col-span-10 lg:col-start-2">
          <Suspense fallback={null}>
            <TidePool />
          </Suspense>
        </div>

        <div className="pointer-events-auto col-span-12 mt-10 lg:col-span-10 lg:col-start-2">
          <Suspense fallback={null}>
            <CupSign />
          </Suspense>
        </div>
      </div>

      <Sticker className="right-[6%] top-[8%] hidden md:block" size="clamp(5rem,8vw,7.5rem)" rotate={12} bob={7}>
        <SunSticker />
      </Sticker>
      <Sticker className="bottom-[4%] left-[4%] hidden md:block" size="clamp(4rem,6vw,5.5rem)" rotate={-8}>
        <FishSticker />
      </Sticker>
    </section>
  );
}
