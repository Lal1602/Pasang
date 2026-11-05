import { Suspense } from "react";
import { twilight, zones } from "@/content/copy";
import { MarineSnow } from "../canvas/MarineSnow";
import { FactRow, Lines, Reveal, ZoneLabel } from "../ui/text";
import { Landmarks } from "./Landmarks";
import { Echogram } from "./twilight/Echogram";
import { Migration } from "./twilight/Migration";

/** 06 · Zona Senja — home of the nightly migration. */
export function Twilight() {
  const z = zones[5];
  return (
    <section
      id="twilight"
      className="zone clip-box twilight relative min-h-[160vh] pb-[clamp(8rem,18vw,14rem)] pt-[clamp(4rem,10vw,8rem)] text-[var(--color-shell)]"
      suppressHydrationWarning
      data-depth-from="200"
      data-depth-to="1000"
      data-zone={z.id_name}
      data-zone-en={z.en}
      data-theme="dark"
    >
      <MarineSnow density={0.8} />
      <Landmarks from={200} to={1000} />
      <div className="wrap grid-12 relative gap-y-12">
        <div className="col-span-12 lg:col-span-10 lg:col-start-2">
          <ZoneLabel index={6} id={z.id_name} en={z.en} depth={z.depth} />
        </div>
        <div className="col-span-12 lg:col-span-7 lg:col-start-6">
          <Lines lines={twilight.title} className="display text-[clamp(2.6rem,1.4rem+5vw,7rem)]" />
        </div>
        <div className="col-span-12 flex flex-col gap-6 md:col-span-7 lg:col-span-5 lg:col-start-6">
          <Reveal className="lede opacity-85">{twilight.body}</Reveal>
          <Migration />
        </div>
        <div className="col-span-12 mt-[clamp(5rem,12vw,10rem)] lg:col-span-10 lg:col-start-2">
          <Suspense fallback={null}>
            <Echogram />
          </Suspense>
        </div>
        <div className="col-span-12 mt-[12vh] lg:col-span-10 lg:col-start-2">
          <FactRow facts={twilight.facts} />
        </div>
      </div>
    </section>
  );
}
