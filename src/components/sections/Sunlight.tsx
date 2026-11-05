import { Suspense } from "react";
import { sunlight, zones } from "@/content/copy";
import { FishSchool } from "../canvas/FishSchool";
import { BubblesSticker, FishSticker, WaveSticker } from "../stickers/shapes";
import { Sticker } from "../stickers/Sticker";
import { FactRow, Lines, Reveal, ZoneLabel } from "../ui/text";
import { Landmarks } from "./Landmarks";
import { ColourDepth } from "./sunlight/ColourDepth";

/** 05 · Zona Cahaya — where nearly all the light (and life) is. */
export function Sunlight() {
  const z = zones[4];
  return (
    <section
      id="sunlight"
      className="zone clip-box relative min-h-[150vh] pb-[clamp(6rem,14vw,12rem)] pt-[clamp(4rem,10vw,8rem)] text-[var(--color-shell)]"
      suppressHydrationWarning
      data-depth-from="5"
      data-depth-to="200"
      data-zone={z.id_name}
      data-zone-en={z.en}
      data-theme="dark"
    >
      <FishSchool bands={[0.09, 0.2, 0.32]} />
      <Landmarks from={5} to={200} />

      <div className="pointer-events-none absolute inset-x-0 top-[18%] flex justify-center overflow-hidden" aria-hidden="true">
        <p className="display select-none whitespace-nowrap text-[clamp(10rem,34vw,34rem)] leading-none text-transparent opacity-30 [-webkit-text-stroke:1px_var(--color-shell)]" data-speed="0.35">
          200 m
        </p>
      </div>

      <div className="wrap grid-12 relative gap-y-12">
        <div className="col-span-12 lg:col-span-10 lg:col-start-2">
          <ZoneLabel index={5} id={z.id_name} en={z.en} depth={z.depth} />
        </div>
        <div className="relative col-span-12 lg:col-span-8 lg:col-start-2">
          <Lines lines={sunlight.title} className="display text-[clamp(2.6rem,1.4rem+5vw,7rem)]" />
          <Sticker className="-top-8 right-[4%]" size="clamp(4.5rem,8vw,7rem)" rotate={-8} bob={5}>
            <FishSticker />
          </Sticker>
        </div>
        <div className="col-span-12 md:col-span-6 lg:col-span-4 lg:col-start-7">
          <Reveal className="lede opacity-85">{sunlight.body}</Reveal>
        </div>
        <div className="col-span-12 lg:col-span-10 lg:col-start-2">
          <FactRow facts={sunlight.facts} />
        </div>
      </div>

      <div className="relative mt-[clamp(6rem,14vw,11rem)]">
        <Suspense fallback={null}>
          <ColourDepth />
        </Suspense>
      </div>

      <Sticker className="right-[10%] top-[33%] hidden md:block" size="clamp(4rem,6vw,5.5rem)" rotate={12} bob={6}>
        <BubblesSticker />
      </Sticker>
      <Sticker className="bottom-[3%] right-[8%]" size="clamp(4rem,7vw,6rem)" rotate={-14}>
        <WaveSticker />
      </Sticker>
    </section>
  );
}
