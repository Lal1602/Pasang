import type { ReactNode } from "react";
import { midnight } from "@/content/copy";
import { Alarm } from "./Alarm";

/**
 * Fig. 3, "Who's there?". Each animal gets a box in normal flow (so it never
 * sits behind the copy) that the creatures canvas (Deep) brings to life; the
 * plate caption below it sits under the lantern's darkness and is found by
 * the lamp, like the animal. Nothing here may set z-index, transform, opacity
 * or filter on a wrapper: captions must share the section's stacking context.
 */

type Entry = { fig: string; latin: string; name: string; note: string; rank?: boolean };

function Specimen({
  id,
  view,
  size,
  entry,
  right = false,
  className = "",
  children,
}: {
  id: string;
  view: [number, number];
  /** Width of the drawing, e.g. "min(24rem, 100%)". */
  size: string;
  entry: Entry;
  right?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <figure className={`col-span-12 flex flex-col gap-6 ${right ? "items-end" : "items-start"} ${className}`}>
      <div data-creature={id} className="relative" style={{ width: size, aspectRatio: `${view[0]} / ${view[1]}` }}>
        {children}
      </div>
      <figcaption data-caption-for={id} className={`plate-cap relative z-[5] ${right ? "plate-cap-right" : ""}`}>
        <span className="plate-fig">{entry.fig}</span>
        <span className="plate-text">
          <span className={`plate-latin ${entry.rank ? "not-italic" : ""}`}>{entry.latin}</span>
          <span className="plate-name">{entry.name}</span>
          <span className="plate-note">{entry.note}</span>
        </span>
      </figcaption>
    </figure>
  );
}

function Hidden({ children, className = "" }: { children: string; className?: string }) {
  return (
    <p className={`relative z-[5] col-span-12 max-w-[16ch] display display-italic text-[clamp(1.9rem,1.1rem+2.6vw,4rem)] leading-[1.04] text-[#CFE6DF] ${className}`}>
      {children}
    </p>
  );
}

/** The field between the title and the facts: five rows, kept clear of the landmark cards and the depth gauge. */
export function DeepField() {
  const g = midnight.guide;
  const [l1, l2, l3] = midnight.hidden;
  return (
    <div className="deep-field wrap">
      <div className="grid-12">
        <div className="relative z-30 col-span-12 flex flex-col gap-2 lg:col-span-5 lg:col-start-2">
          <p className="mono opacity-80">{g.kicker}</p>
          <p className="max-w-[24rem] text-[0.9rem] leading-relaxed text-[#CFE6DF] opacity-75">{g.note}</p>
        </div>
      </div>
      <div className="deep-row grid-12">
        <Hidden className="lg:col-span-6 lg:col-start-2">{l1}</Hidden>
        <Specimen id="angler" view={[320, 220]} size="min(24rem, 100%)" entry={g.angler} right className="lg:col-span-4 lg:col-start-8" />
      </div>
      <div className="deep-row grid-12">
        <Specimen id="atolla" view={[240, 260]} size="min(15rem, 72%)" entry={g.atolla} className="lg:col-span-3 lg:col-start-2">
          <Alarm label={g.atolla.label} action={g.atolla.action} />
        </Specimen>
        <Hidden className="lg:col-span-5 lg:col-start-7 lg:justify-self-end lg:text-right">{l2}</Hidden>
      </div>
      {/* From here down the right-hand lane belongs to the landmark cards (2,992 m hangs at 66% of the zone). */}
      <div className="deep-row grid-12">
        <Specimen id="gulper" view={[460, 170]} size="min(30rem, 100%)" entry={g.gulper} className="lg:col-span-6 lg:col-start-2" />
      </div>
      <div className="deep-row grid-12">
        <Specimen id="loosejaw" view={[340, 150]} size="min(24rem, 100%)" entry={g.loosejaw} className="lg:col-span-5 lg:col-start-3" />
      </div>
      <div className="deep-row grid-12">
        <Hidden className="lg:col-span-4 lg:col-start-2">{l3}</Hidden>
        <Specimen id="siphonophore" view={[160, 420]} size="min(7.5rem, 46%)" entry={g.siphonophore} className="lg:col-span-2 lg:col-start-6" />
      </div>
    </div>
  );
}
