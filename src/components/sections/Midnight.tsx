import { midnight, zones } from "@/content/copy";
import { seeded } from "@/lib/math";
import { Plankton } from "../canvas/Plankton";
import { FactRow, Lines, ZoneLabel } from "../ui/text";
import { Landmarks } from "./Landmarks";
import { DeepField } from "./midnight/Creatures";
import { Deep } from "./midnight/Deep";
import { Lantern } from "./midnight/Lantern";

const rand = seeded(1337);
const SPECKS = Array.from({ length: 42 }, () => ({
  left: `${(rand() * 100).toFixed(2)}%`,
  top: `${(rand() * 100).toFixed(2)}%`,
  d: `${(4 + rand() * 6).toFixed(2)}s`,
  delay: `${(rand() * 8).toFixed(2)}s`,
  big: rand() > 0.85,
}));

/** 07 · Zona Tengah Malam — no sunlight; your cursor is the only lamp. */
export function Midnight() {
  const z = zones[6];
  return (
    <section
      id="midnight"
      className="zone clip-box relative bg-[var(--color-abyss)] pb-[clamp(9rem,24vw,22rem)] pt-[clamp(4rem,10vw,8rem)] text-[var(--color-shell)]"
      suppressHydrationWarning
      data-depth-from="1000"
      data-depth-to="4000"
      data-zone={z.id_name}
      data-zone-en={z.en}
      data-theme="dark"
      data-cursor-mode="ember"
      data-cursor-hint="Lantern"
    >
      <Plankton />
      <Lantern />
      <Deep />
      <Landmarks from={1000} to={4000} />

      <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
        {SPECKS.map((s, i) => (
          <span
            key={i}
            className="speck"
            style={{ left: s.left, top: s.top, ["--d" as string]: s.d, ["--delay" as string]: s.delay, ...(s.big ? { width: 5, height: 5 } : null) }}
          />
        ))}
      </div>

      <div className="wrap grid-12 relative z-30 gap-y-12">
        <div className="col-span-12 flex flex-col gap-8 lg:col-span-10 lg:col-start-2">
          <div className="flex items-center justify-between gap-6">
            <ZoneLabel index={7} id={z.id_name} en={z.en} depth={z.depth} />
            <p className="mono hidden opacity-70 md:block">{midnight.hint}</p>
          </div>
          <Lines lines={midnight.title} className="display text-[clamp(2.6rem,1.4rem+5vw,7rem)] opacity-90" />
          <p className="max-w-[26rem] text-[0.95rem] leading-relaxed text-[#CFE6DF] opacity-80" data-fade="">
            {midnight.plankton}
          </p>
        </div>
      </div>

      {/* Fig. 3: what the lantern finds. In flow, so it never sits behind the copy. */}
      <DeepField />

      <div className="wrap relative z-30 mt-[clamp(2rem,6vh,4rem)]">
        {/* Phones: keep clear of the landmark chips on the right edge. */}
        <div className="pr-12 md:pr-0 lg:mx-[8.33%]">
          <FactRow facts={midnight.facts} />
        </div>
      </div>
    </section>
  );
}
