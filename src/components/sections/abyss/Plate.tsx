import type { CSSProperties } from "react";
import { abyss, landmarks } from "@/content/copy";
import { seeded } from "@/lib/math";

/**
 * Fig. 4, the measured plate behind Abisal. Everything is pinned at its true
 * depth: a zone maps its range linearly over its height and the gauge reads
 * mid-screen, so each mark crosses the middle of the screen as the gauge
 * shows it.
 *
 * Wide screens (lg+): the plate owns columns 6–12 and the copy owns the left
 * lane, so nothing pinned here can meet the copy or the sticky instrument.
 * Inside the plate, in % of its width: the depth scale on the left edge,
 * Everest hung on a plumb axis at 38% (64% wide, symmetric about it), the
 * notes in a column from 55%. The flank is checked against every label it
 * passes. Below lg the plate becomes a thin lane on the left, its notes tap chips.
 */

const FROM = 4000;
const TO = 10935;
const SUMMIT = 8849;
const at = (m: number) => `${(((m - FROM) / (TO - FROM)) * 100).toFixed(3)}%`;
const fmt = new Intl.NumberFormat("en-US");

const AXIS = "38%";
const COLUMN = "55%";
/** Where the scale's labels end, so a leader from the scale starts clear of them. */
const AFTER_LABELS = "3.4rem";
const MAJOR = [5000, 6000, 7000, 8000, 9000, 10000];
const MINOR = [4500, 5500, 6500, 7500, 8500, 9500, 10500];

/** Everest's outline in a 400×700 box, summit at (200, 700): the mountain hung from the surface. */
const OUTLINE =
  "M0 0 H400 L388 30 L377 58 L366 74 L346 112 L336 140 L324 196 L316 214 L294 246 L282 290 L273 336 L266 372 L252 404 L242 430 L235 478 L227 540 L218 590 L210 632 L204 668 L200 700 L195 664 L189 630 L180 592 L169 560 L156 526 L146 500 L136 470 L128 430 L118 392 L108 368 L96 340 L86 318 L76 280 L64 236 L56 210 L46 184 L36 150 L28 112 L18 70 L8 30 Z";
/** The main ridge, from the summit up; the face to its right is in shadow. */
const RIDGE = "M200 700 L203 640 L207 590 L213 530 L222 470 L234 410 L247 350 L262 290 L280 230 L300 170 L322 110 L346 50 L362 0";
const SHADE = `${RIDGE} H400 L388 30 L377 58 L366 74 L346 112 L336 140 L324 196 L316 214 L294 246 L282 290 L273 336 L266 372 L252 404 L242 430 L235 478 L227 540 L218 590 L210 632 L204 668 Z`;

const lm = (m: number) => {
  const l = landmarks.find((x) => x.m === m);
  if (!l) throw new Error(`landmark ${m} missing`);
  return l;
};

type Note = {
  m: number;
  title: string;
  note: string;
  /** Text above or below its leader. */
  place: "above" | "below";
  /** The leader starts at the depth scale or at the plumb axis. */
  from: "scale" | "axis";
  dashed?: boolean;
  /** Rests on the floor rather than at its (19 m higher) depth. */
  floor?: boolean;
};

const NOTES: Note[] = [
  { m: abyss.hadal.m, title: abyss.hadal.title, note: abyss.hadal.note, place: "below", from: "scale", dashed: true },
  { ...lm(8336), place: "above", from: "scale" },
  { ...lm(SUMMIT), place: "below", from: "axis" },
  { ...lm(10916), place: "above", from: "axis", floor: true },
];

/** Where a note's leader sits: its depth, or just above the floor. */
const y = (n: Note): CSSProperties => (n.floor ? { bottom: "calc(var(--floor-line) + 0.9rem)" } : { top: at(n.m) });

const rand = seeded(2026);
const PUFFS = Array.from({ length: 9 }, (_, i) => {
  const side = i % 2 ? 1 : -1;
  return {
    "--dx": `${(side * (12 + rand() * 90)).toFixed(0)}px`,
    "--dy": `${(-18 - rand() * 60).toFixed(0)}px`,
    "--s": (1.6 + rand() * 1.8).toFixed(2),
    "--delay": `${(rand() * 0.45).toFixed(2)}s`,
  } as CSSProperties;
});

function Everest({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 400 700" preserveAspectRatio="none" className="block h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9CC5BF" stopOpacity=".085" />
          <stop offset="1" stopColor="#9CC5BF" stopOpacity=".02" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9CC5BF" stopOpacity=".07" />
          <stop offset="1" stopColor="#9CC5BF" stopOpacity=".025" />
        </linearGradient>
      </defs>
      <path d={OUTLINE} fill={`url(#${id}-fill)`} />
      <path d={SHADE} fill={`url(#${id}-shade)`} />
      <path d={RIDGE} fill="none" stroke="#CFE6DF" strokeOpacity=".14" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <path d="M200 0 V700" fill="none" stroke="#CFE6DF" strokeOpacity=".16" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />
      <path
        d={OUTLINE}
        fill="none"
        stroke="#CFE6DF"
        strokeOpacity=".34"
        strokeWidth="1"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** The water under the summit, dimensioned. Measure.tsx pays it out as you sink. */
function Tape({ vertical = false }: { vertical?: boolean }) {
  return (
    <div
      className="sheet-tape"
      style={{ left: vertical ? "50%" : AXIS, top: at(SUMMIT), bottom: "var(--floor-line)" }}
      data-measure=""
      data-vertical={vertical ? "" : undefined}
    >
      <span className="sheet-tape-ghost" />
      <span className="sheet-tape-cap" />
      <span className="sheet-tape-cap sheet-tape-cap-floor" />
      <span className="sheet-tape-line" data-measure-line="" />
      <span className="sheet-tape-cap sheet-tape-end" data-measure-end="" />
      <span className="sheet-tape-label" data-measure-label="">
        <span className="sheet-tape-value" data-measure-value="">
          0 m
        </span>
        <span className="sheet-tape-caption">{abyss.measure.caption}</span>
      </span>
    </div>
  );
}

function Puff({ left }: { left: string }) {
  return (
    <div className="absolute" style={{ left, bottom: "var(--floor-line)" }} aria-hidden="true">
      {PUFFS.map((s, i) => (
        <span key={i} className="silt-puff" style={s} />
      ))}
    </div>
  );
}

/** lg+: scale, mountain, axis, notes in their own column. */
function Wide() {
  return (
    <div className="sheet absolute inset-y-0 left-0 right-[5.5rem] hidden lg:block">
      <div className="absolute top-0" style={{ left: "6%", width: "64%", height: at(SUMMIT) }}>
        <Everest id="everest-wide" />
      </div>

      <div className="sheet-rule" style={{ left: 0 }} aria-hidden="true" />
      {MINOR.map((m) => (
        <span key={m} className="sheet-tick" style={{ top: at(m) }} aria-hidden="true" />
      ))}
      {MAJOR.map((m) => (
        <span key={m} className="contents" aria-hidden="true">
          <span className="sheet-tick" data-major="" style={{ top: at(m) }} />
          <span className="sheet-tick-label" style={{ top: at(m) }}>
            {fmt.format(m)}
          </span>
        </span>
      ))}

      <span className="sheet-summit" style={{ left: AXIS, top: at(SUMMIT) }} aria-hidden="true" />
      <Tape />
      <p className="sheet-foot mono" style={{ left: `calc(${AXIS} + 0.75rem)` }}>
        {abyss.floor.label} · {abyss.floor.depth}
      </p>

      {NOTES.map((n) => (
        <div key={n.m}>
          {/* From the scale itself; the dashed hadal line starts after the 6,000 label it shares a height with. */}
          <span
            className="sheet-leader"
            data-dashed={n.dashed ? "" : undefined}
            style={{ ...y(n), left: n.from === "axis" ? AXIS : n.dashed ? AFTER_LABELS : 0, right: `calc(100% - ${COLUMN})` }}
            aria-hidden="true"
          />
          <aside
            className="sheet-note"
            data-place={n.place}
            data-floor={n.floor ? "" : undefined}
            style={{ ...y(n), left: COLUMN }}
            aria-label={`${fmt.format(n.m)} metres: ${n.title}`}
            data-fade=""
          >
            <p className="sheet-depth">{fmt.format(n.m)} m</p>
            <p className="sheet-title">{n.title}</p>
            <p className="sheet-text">{n.note}</p>
          </aside>
        </div>
      ))}

      <Puff left={AXIS} />
    </div>
  );
}

/** Below lg: a lane down the left edge; notes open on tap, over the text. */
function Narrow() {
  return (
    <div className="sheet absolute inset-y-0 left-0 w-[3.25rem] lg:hidden">
      <div className="absolute inset-x-0 top-0" style={{ height: at(SUMMIT) }}>
        <Everest id="everest-narrow" />
      </div>
      {MAJOR.map((m) => (
        <span key={m} className="sheet-tick" data-major="" style={{ top: at(m) }} aria-hidden="true" />
      ))}
      <Tape vertical />
      <p className="sheet-foot mono" style={{ left: "calc(50% + 0.75rem)" }}>
        {abyss.floor.label} · {abyss.floor.depth}
      </p>
      {NOTES.map((n) => (
        <details
          key={n.m}
          name="abyss-notes"
          className="sheet-chip pointer-events-auto absolute inset-x-0"
          data-floor={n.floor ? "" : undefined}
          style={y(n)}
        >
          <summary className="sheet-chip-mark">
            <span className="sheet-chip-ring" aria-hidden="true" />
            <span className="sheet-chip-m">{fmt.format(n.m)}</span>
            <span className="sr-only">
              {" "}
              m: {n.title}
            </span>
          </summary>
          <div className="sheet-chip-card">
            <p className="sheet-depth">{fmt.format(n.m)} m</p>
            <p className="sheet-title">{n.title}</p>
            <p className="sheet-text">{n.note}</p>
          </div>
        </details>
      ))}
      <Puff left="50%" />
    </div>
  );
}

export function Plate() {
  return (
    <div className="pointer-events-none absolute inset-0 z-[5]">
      <div className="wrap grid-12 h-full grid-rows-[100%]">
        <div className="relative col-span-12 lg:col-start-6 lg:col-end-13">
          <Wide />
          <Narrow />
        </div>
      </div>
    </div>
  );
}
