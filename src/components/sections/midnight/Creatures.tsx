import type { ReactNode } from "react";
import { midnight } from "@/content/copy";
import { Alarm } from "./Alarm";
import { FieldLog, SpectrumPlate } from "./FieldLog";

/**
 * Fig. 3, "Who's there?". An oceanographic specimen plate across 1,000–4,000 m.
 * Each animal gets a box in normal flow (never behind copy) rendered live by
 * Deep.tsx; its plate caption and marginal field notes sit under the lantern's
 * darkness (z-[5]) so the lamp reveals them, while delicate in-flow bathymetric
 * datum rules and the Field Log sit above (z-[22]/z-30) so the plate always
 * reads as a structured almanac without ever colliding with text or landmarks.
 *
 * Stacking-context invariant: wrappers containing z-[5] elements MUST NOT set
 * z-index, transform, opacity, or filter.
 */

type Entry = {
  fig: string;
  latin: string;
  name: string;
  note: string;
  depth: string;
  length: string;
  nm: string;
  glow: string;
  rank?: boolean;
};

function Specimen({
  id,
  view,
  size,
  entry,
  right = false,
  className = "",
  prompt,
  children,
}: {
  id: string;
  view: [number, number];
  /** Width of the drawing, e.g. "min(26rem, 100%)". */
  size: string;
  entry: Entry;
  right?: boolean;
  className?: string;
  prompt?: string;
  children?: ReactNode;
}) {
  return (
    <figure
      id={`specimen-${id}`}
      className={`col-span-12 flex flex-col gap-5 ${right ? "items-end" : "items-start"} ${className}`}
    >
      <div data-creature={id} className="relative" style={{ width: size, aspectRatio: `${view[0]} / ${view[1]}` }}>
        {children}
      </div>
      <figcaption data-caption-for={id} className={`plate-cap relative z-[5] ${right ? "plate-cap-right" : ""}`}>
        <span className="plate-fig">{entry.fig}</span>
        <span className="plate-text">
          <span className={`plate-latin ${entry.rank ? "not-italic" : ""}`}>{entry.latin}</span>
          <span className="plate-name">{entry.name}</span>
          <span className="plate-note">{entry.note}</span>
          <span className={`plate-meta mono ${right ? "justify-end" : ""}`}>
            <span className="inline-block size-1.5 shrink-0 rounded-full" style={{ backgroundColor: entry.glow }} aria-hidden="true" />
            <span>{entry.depth}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.length}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.nm}</span>
          </span>
          {prompt ? <span className="mono mt-1 text-[0.58rem] text-[#8AC4F8]/80">{prompt}</span> : null}
        </span>
      </figcaption>
    </figure>
  );
}

function Hidden({ children, className = "" }: { children: string; className?: string }) {
  return (
    <p className={`relative z-[5] max-w-[16ch] display display-italic text-[clamp(1.85rem,1.05rem+2.5vw,3.75rem)] leading-[1.05] text-[#CFE6DF] ${className}`}>
      {children}
    </p>
  );
}

function FieldNote({ code, title, body, right = false }: { code: string; title: string; body: string; right?: boolean }) {
  return (
    <div className={`relative z-[5] mt-5 flex max-w-[22rem] flex-col gap-1.5 border-t border-[#CFE6DF]/20 pt-3 ${right ? "items-end text-right" : ""}`}>
      <span className="mono text-[0.6rem] text-[#CFE6DF]/65">
        {code} · {title}
      </span>
      <p className="text-[0.86rem] leading-relaxed text-[#CFE6DF]/80">{body}</p>
    </div>
  );
}

/**
 * In-flow bathymetric depth separator rendered between specimen bands so depth
 * ticks, water temperature, and pressure never overlap captions, diagrams, or
 * landmarks at any viewport size.
 */
function DatumRule({ m, temp, atm }: { m: string; temp: string; atm: string }) {
  return (
    <div className="grid-12 pointer-events-none my-1" aria-hidden="true">
      <div className="relative z-[22] col-span-12 flex items-center gap-3 lg:col-span-10 lg:col-start-2">
        <span className="mono shrink-0 text-[0.56rem] tabular-nums text-[#CFE6DF]/42">{m}</span>
        <span className="h-px flex-1 border-t border-dashed border-[#CFE6DF]/[0.11]" />
        <span className="mono shrink-0 text-[0.56rem] tabular-nums text-[#CFE6DF]/34">
          {temp} · {atm}
        </span>
      </div>
    </div>
  );
}

/** Fig. 3ii — Bathypelagic environmental ledger balancing the Siphonophore row. */
function AbyssalLedger() {
  const cond = midnight.plate.conditions;
  return (
    <div className="flex flex-col gap-3">
      {/* Header rail subtly visible above the darkness veil */}
      <div className="relative z-[22] border-t border-[#CFE6DF]/20 pt-3">
        <span className="mono text-[0.62rem] text-[#CFE6DF]/65">{cond.kicker}</span>
      </div>
      {/* Rows sit under the lantern veil for crisp illumination */}
      <dl className="relative z-[5] flex flex-col divide-y divide-[#CFE6DF]/12">
        {cond.rows.map((r) => (
          <div key={r.k} className="flex items-baseline justify-between gap-4 py-2">
            <dt className="mono text-[0.6rem] text-[#CFE6DF]/60">{r.k}</dt>
            <dd className="display text-[1.05rem] text-[#CFE6DF]">{r.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The Fig. 3 oceanographic plate between the title and the summary facts. */
export function DeepField() {
  const g = midnight.guide;
  const [l1, l2, l3] = midnight.hidden;
  const [n1, n2, n3] = midnight.plate.notes;
  const [d1, d2, d3, d4, d5] = midnight.plate.datum;

  return (
    <div className="deep-field wrap relative">
      {/* Plate header: Fig. 3 guide on the left, live Specimen Field Log on the right */}
      <div className="grid-12 mb-8 items-start gap-y-8">
        <div className="relative z-30 col-span-12 flex flex-col gap-2.5 lg:col-span-5 lg:col-start-2">
          <p className="mono opacity-80">{g.kicker}</p>
          <p className="max-w-[26rem] text-[0.94rem] leading-relaxed text-[#CFE6DF] opacity-80">{g.note}</p>
        </div>
        <div className="col-span-12 lg:col-span-5 lg:col-start-7">
          <FieldLog />
        </div>
      </div>

      <DatumRule {...d1} />

      {/* Row 1: Quote + Note 3.1 (left) | Anglerfish 3a (right) */}
      <div className="deep-row grid-12">
        <div className="col-span-12 lg:col-span-5 lg:col-start-2">
          <Hidden>{l1}</Hidden>
          <FieldNote {...n1} />
        </div>
        <Specimen id="angler" view={[320, 220]} size="min(26rem, 100%)" entry={g.angler} right className="lg:col-span-5 lg:col-start-7" />
      </div>

      <DatumRule {...d2} />

      {/* Row 2: Atolla 3b (left) | Quote + Note 3.2 (right) */}
      <div className="deep-row grid-12">
        <Specimen
          id="atolla"
          view={[240, 260]}
          size="min(18.5rem, 84%)"
          entry={g.atolla}
          prompt={g.atolla.prompt}
          className="lg:col-span-4 lg:col-start-2"
        >
          <Alarm label={g.atolla.label} action={g.atolla.action} />
        </Specimen>
        <div className="col-span-12 flex flex-col items-end lg:col-span-5 lg:col-start-7">
          <Hidden className="text-right">{l2}</Hidden>
          <FieldNote {...n2} right />
        </div>
      </div>

      <DatumRule {...d3} />

      {/* Row 3: Gulper eel 3c (left) | Fig. 3i Bioluminescence Spectrum (right) */}
      <div className="deep-row grid-12">
        <Specimen id="gulper" view={[460, 170]} size="min(31rem, 100%)" entry={g.gulper} className="lg:col-span-6 lg:col-start-2" />
        <div className="col-span-12 lg:col-span-4 lg:col-start-8">
          <SpectrumPlate />
        </div>
      </div>

      <DatumRule {...d4} />

      {/* Row 4: Stoplight loosejaw 3d (left); right lane holds the 2,992 m Cuvier's beaked whale landmark */}
      <div className="deep-row grid-12">
        <Specimen id="loosejaw" view={[340, 150]} size="min(26rem, 100%)" entry={g.loosejaw} className="lg:col-span-5 lg:col-start-2" />
      </div>

      <DatumRule {...d5} />

      {/* Row 5: Quote + Note 3.3 (left) | Enlarged Siphonophore 3e (center) | Fig. 3ii Ledger (right) */}
      <div className="deep-row grid-12">
        <div className="col-span-12 lg:col-span-4 lg:col-start-2">
          <Hidden>{l3}</Hidden>
          <FieldNote {...n3} />
        </div>
        <Specimen id="siphonophore" view={[160, 420]} size="min(11.5rem, 56%)" entry={g.siphonophore} className="lg:col-span-3 lg:col-start-6" />
        <div className="col-span-12 lg:col-span-3 lg:col-start-9">
          <AbyssalLedger />
        </div>
      </div>
    </div>
  );
}
