import { Suspense } from "react";
import { abyss, zones } from "@/content/copy";
import { MarineSnow } from "../canvas/MarineSnow";
import { Lines, Reveal, ZoneLabel } from "../ui/text";
import { Measure } from "./abyss/Measure";
import { Plate } from "./abyss/Plate";
import { Pressure } from "./abyss/Pressure";
import { Seafloor } from "./abyss/Seafloor";

/**
 * 08 · Abisal — Fig. 4, a measured plate down to Challenger Deep. The copy
 * keeps to its own lane (left; below lg, inset beside the plate's thin lane)
 * and the plate (Plate) holds everything pinned at a true depth, so the two
 * never meet. The bottom padding is the floor strip.
 */
export function Abyss() {
  const z = zones[7];
  return (
    <section
      id="abyss"
      className="zone clip-box relative min-h-[220vh] bg-[var(--color-trench)] pb-[calc(clamp(9rem,14vw,12rem)+2rem)] pt-[clamp(5rem,12vw,10rem)] text-[var(--color-shell)]"
      suppressHydrationWarning
      data-depth-from="4000"
      data-depth-to="10935"
      data-zone={z.id_name}
      data-zone-en={z.en}
      data-theme="dark"
    >
      <MarineSnow density={0.35} color="190, 210, 205" />
      <Plate />
      <Suspense fallback={null}>
        <Seafloor />
        <Measure />
      </Suspense>
      <div className="wrap grid-12 relative">
        <div className="col-span-12 flex flex-col pl-16 lg:col-span-5 lg:col-start-1 lg:pl-0 xl:col-span-4 xl:col-start-2">
          <ZoneLabel index={8} id={z.id_name} en={z.en} depth={z.depth} />
          <p className="mono mt-3 opacity-60">{abyss.kicker}</p>

          {/* The instrument sticks only within this track, so it leaves before the copy arrives. */}
          <div className="mt-[clamp(3rem,8vh,5rem)] h-[100vh]">
            <div className="sticky top-[24vh]">
              <Pressure />
            </div>
          </div>

          <div className="mt-[clamp(3rem,8vh,5rem)] flex flex-col gap-6">
            <p className="mono flex flex-wrap gap-x-4 opacity-70">
              <span>{abyss.place}</span>
              <span className="whitespace-pre opacity-70">{abyss.coords}</span>
            </p>
            <Lines lines={abyss.title} className="abyss-title display display-italic" />
            <Reveal className="lede max-w-[32rem] opacity-80">{abyss.body}</Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
