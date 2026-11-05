import type { ReactNode } from "react";

/**
 * Sticker art. Every sticker is a die-cut: the silhouette is drawn three times —
 * a hard offset shadow, a thick cream border, then the art on top. No filters,
 * so they cost nothing to move.
 */
export const C = {
  shell: "#F7F1E8",
  ink: "#1D2A2F",
  deep: "#123440",
  coral: "#D9765A",
  coralLight: "#EBA58C",
  sun: "#E9B949",
  seaglass: "#9CC5BF",
  shallow: "#4F9A9A",
  sand: "#EFE6D8",
  wetsand: "#C9B79A",
  pale: "#DCEBE6",
};

export function Die({
  shape,
  children,
  viewBox = "0 0 120 120",
  border = C.shell,
  width = 9,
}: {
  shape: ReactNode;
  children: ReactNode;
  viewBox?: string;
  border?: string;
  width?: number;
}) {
  return (
    <svg viewBox={viewBox} aria-hidden="true" focusable="false">
      <g
        className="sticker-shadow"
        fill="rgba(11,28,36,.2)"
        stroke="rgba(11,28,36,.2)"
        strokeWidth={width}
        strokeLinejoin="round"
      >
        {shape}
      </g>
      <g fill={border} stroke={border} strokeWidth={width} strokeLinejoin="round">
        {shape}
      </g>
      {children}
    </svg>
  );
}

const fmt = (n: number) => n.toFixed(2);

function spiral(cx: number, cy: number, turns: number, r0: number, r1: number, steps = 90) {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    const r = r0 + (r1 - r0) * t;
    d += `${i ? "L" : "M"}${fmt(cx + Math.cos(a) * r)} ${fmt(cy + Math.sin(a) * r)}`;
  }
  return d;
}

function star(cx: number, cy: number, n: number, ro: number, ri: number, rot = -Math.PI / 2) {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const r = i % 2 ? ri : ro;
    d += `${i ? "L" : "M"}${fmt(cx + Math.cos(a) * r)} ${fmt(cy + Math.sin(a) * r)}`;
  }
  return d + "Z";
}

const SHELL_SPIRAL = spiral(60, 60, 3.2, 2, 34);
const SNAIL_SPIRAL = spiral(56, 52, 2.6, 2, 24);
const STAR = star(60, 62, 5, 48, 21);

export function SunSticker() {
  return (
    <Die
      shape={
        <>
          <circle cx="60" cy="48" r="34" />
          <ellipse cx="60" cy="92" rx="44" ry="16" />
        </>
      }
    >
      <circle cx="60" cy="48" r="28" fill={C.sun} />
      <path d="M32 58h56" stroke={C.shell} strokeWidth="5" opacity=".6" />
      <g stroke={C.shallow} strokeWidth="4.5" strokeLinecap="round">
        <path d="M24 86h72" />
        <path d="M34 95h52" />
        <path d="M46 104h28" />
      </g>
    </Die>
  );
}

export function WaveSticker() {
  return (
    <Die shape={<rect x="8" y="28" width="104" height="64" rx="32" />}>
      <rect x="8" y="28" width="104" height="64" rx="32" fill={C.seaglass} />
      <g fill="none" stroke={C.deep} strokeWidth="4.5" strokeLinecap="round">
        <path d="M24 48q9-8 18 0t18 0 18 0 18 0" />
        <path d="M24 60q9-8 18 0t18 0 18 0 18 0" />
        <path d="M24 72q9-8 18 0t18 0 18 0 18 0" />
      </g>
    </Die>
  );
}

export function ShellSticker() {
  return (
    <Die shape={<circle cx="60" cy="60" r="44" />}>
      <circle cx="60" cy="60" r="40" fill={C.coralLight} />
      <path d={SHELL_SPIRAL} fill="none" stroke={C.ink} strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="60" cy="60" r="3.5" fill={C.ink} />
    </Die>
  );
}

export function StarSticker() {
  return (
    <Die shape={<path d={STAR} />} width={12}>
      <path d={STAR} fill={C.coral} stroke={C.coral} strokeWidth="9" strokeLinejoin="round" />
      <g fill={C.shell} opacity=".85">
        <circle cx="60" cy="62" r="4" />
        <circle cx="60" cy="40" r="2.6" />
        <circle cx="80" cy="56" r="2.6" />
        <circle cx="73" cy="79" r="2.6" />
        <circle cx="47" cy="79" r="2.6" />
        <circle cx="40" cy="56" r="2.6" />
      </g>
    </Die>
  );
}

export function AnemoneSticker() {
  const tentacles = [
    "M34 70 C26 52 30 40 22 30",
    "M42 66 C38 48 44 36 40 22",
    "M52 64 C52 46 56 34 54 16",
    "M62 64 C64 46 70 36 70 18",
    "M72 66 C76 50 84 40 86 26",
    "M80 70 C88 58 96 50 100 38",
  ];
  return (
    <Die
      shape={
        <>
          <path d="M22 96 Q20 66 60 62 Q100 66 98 96 Z" />
          {tentacles.map((d) => (
            <path key={d} d={d} fill="none" strokeWidth="18" strokeLinecap="round" />
          ))}
        </>
      }
    >
      <g fill="none" stroke={C.coralLight} strokeWidth="7" strokeLinecap="round">
        {tentacles.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <path d="M22 96 Q20 66 60 62 Q100 66 98 96 Z" fill={C.coral} />
      <path d="M36 84 Q60 76 84 84" fill="none" stroke={C.shell} strokeWidth="3" opacity=".6" strokeLinecap="round" />
    </Die>
  );
}

export function CrabSticker() {
  return (
    <Die
      shape={
        <>
          <path d="M28 76 A32 32 0 0 1 92 76 Z" />
          <circle cx="22" cy="44" r="14" />
          <circle cx="98" cy="44" r="14" />
          <rect x="24" y="74" width="72" height="22" rx="10" />
        </>
      }
    >
      <g stroke={C.coral} strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M34 80 L22 94" />
        <path d="M46 82 L40 98" />
        <path d="M74 82 L80 98" />
        <path d="M86 80 L98 94" />
        <path d="M36 62 Q26 58 24 50" />
        <path d="M84 62 Q94 58 96 50" />
      </g>
      <path d="M28 76 A32 32 0 0 1 92 76 Z" fill={C.coral} />
      <path d="M12 44 a10 10 0 1 0 20 -2 L22 46 Z" fill={C.coral} />
      <path d="M108 44 a10 10 0 1 1 -20 -2 L98 46 Z" fill={C.coral} />
      <g fill={C.ink}>
        <circle cx="52" cy="56" r="3" />
        <circle cx="68" cy="56" r="3" />
      </g>
    </Die>
  );
}

export function UrchinSticker() {
  const spines = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2;
    return `M${fmt(60 + Math.cos(a) * 22)} ${fmt(60 + Math.sin(a) * 22)}L${fmt(60 + Math.cos(a) * 42)} ${fmt(60 + Math.sin(a) * 42)}`;
  }).join("");
  return (
    <Die shape={<circle cx="60" cy="60" r="46" />}>
      <path d={spines} stroke={C.deep} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="60" cy="60" r="24" fill={C.deep} />
      <circle cx="54" cy="54" r="6" fill={C.shallow} opacity=".6" />
    </Die>
  );
}

export function LimpetSticker() {
  return (
    <Die shape={<path d="M14 92 Q60 4 106 92 Q60 104 14 92 Z" />}>
      <path d="M14 92 Q60 4 106 92 Q60 104 14 92 Z" fill={C.wetsand} />
      <g stroke={C.ink} strokeWidth="2.6" strokeLinecap="round" opacity=".75">
        <path d="M60 36 L30 92" />
        <path d="M60 36 L46 96" />
        <path d="M60 36 L60 98" />
        <path d="M60 36 L74 96" />
        <path d="M60 36 L90 92" />
      </g>
      <circle cx="60" cy="36" r="5" fill={C.ink} />
    </Die>
  );
}

export function SnailSticker() {
  return (
    <Die
      shape={
        <>
          <circle cx="56" cy="52" r="32" />
          <rect x="18" y="74" width="86" height="20" rx="10" />
        </>
      }
    >
      <rect x="18" y="76" width="86" height="14" rx="7" fill={C.seaglass} />
      <circle cx="56" cy="52" r="29" fill={C.shallow} />
      <path d={SNAIL_SPIRAL} fill="none" stroke={C.shell} strokeWidth="3" strokeLinecap="round" />
      <path d="M96 76 L104 62" stroke={C.ink} strokeWidth="3" strokeLinecap="round" />
    </Die>
  );
}

export function FishSticker({ tone = C.seaglass }: { tone?: string }) {
  return (
    <Die shape={<path d="M12 60 Q50 18 88 60 Q50 102 12 60 Z M84 60 L112 38 L112 82 Z" />}>
      <path d="M84 60 L110 40 L110 80 Z" fill={C.shallow} />
      <path d="M12 60 Q50 18 88 60 Q50 102 12 60 Z" fill={tone} />
      <path d="M58 40 Q50 60 58 80" fill="none" stroke={C.deep} strokeWidth="3" strokeLinecap="round" opacity=".55" />
      <circle cx="32" cy="56" r="4" fill={C.ink} />
    </Die>
  );
}

export function JellySticker() {
  return (
    <Die
      shape={
        <>
          <path d="M20 58 Q20 16 60 16 Q100 16 100 58 Z" />
          <rect x="30" y="54" width="60" height="58" rx="14" />
        </>
      }
    >
      <g fill="none" stroke={C.seaglass} strokeWidth="4" strokeLinecap="round">
        <path d="M38 58 q-6 12 0 24 t0 24" />
        <path d="M52 58 q6 12 0 24 t0 26" />
        <path d="M68 58 q-6 12 0 24 t0 26" />
        <path d="M82 58 q6 12 0 24 t0 24" />
      </g>
      <path d="M20 58 Q20 16 60 16 Q100 16 100 58 Q80 52 60 58 Q40 52 20 58 Z" fill={C.pale} />
      <path d="M36 40 Q48 26 64 26" fill="none" stroke={C.shell} strokeWidth="4" strokeLinecap="round" />
    </Die>
  );
}

export function BubblesSticker() {
  const bubbles: [number, number, number][] = [
    [46, 72, 22],
    [80, 50, 15],
    [70, 90, 10],
    [36, 34, 10],
    [92, 82, 7],
  ];
  return (
    <Die shape={bubbles.map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r + 4} />)}>
      {bubbles.map(([x, y, r]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r={r} fill={C.pale} stroke={C.shallow} strokeWidth="2.5" />
          <path
            d={`M${x - r * 0.55} ${y - r * 0.15} a${r * 0.6} ${r * 0.6} 0 0 1 ${r * 0.45} ${-r * 0.42}`}
            fill="none"
            stroke={C.shell}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      ))}
    </Die>
  );
}

/** Not a die-cut: two strokes of ink, like gulls in a margin sketch. */
export function Gulls({ color = "currentColor" }: { color?: string }) {
  return (
    <svg viewBox="0 0 120 60" aria-hidden="true" focusable="false">
      <g fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 30 Q18 18 28 28 Q38 18 48 30" />
        <path d="M66 18 Q73 10 80 16 Q87 10 94 18" />
        <path d="M86 44 Q91 38 96 42 Q101 38 106 44" />
      </g>
    </svg>
  );
}

export function BadgeSticker({
  text,
  id,
  tone = C.deep,
  ink = C.shell,
}: {
  text: string;
  id: string;
  tone?: string;
  ink?: string;
}) {
  // The ring of text spins on its own <svg> element so the compositor can rotate
  // it; animating an SVG <g> would repaint the sticker every frame.
  return (
    <span className="relative block">
      <Die shape={<circle cx="60" cy="60" r="54" />}>
        <circle cx="60" cy="60" r="50" fill={tone} />
        <path d="M44 62q4-5 8 0t8 0 8 0 8 0" fill="none" stroke={C.sun} strokeWidth="3" strokeLinecap="round" />
      </Die>
      <svg viewBox="0 0 120 120" className="spin-slow absolute inset-0 h-full w-full" aria-hidden="true" focusable="false">
        <defs>
          <path id={id} d="M60 60 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" />
        </defs>
        <text fill={ink} fontSize="9.6" letterSpacing="2.4" style={{ fontFamily: "var(--font-mono)", textTransform: "uppercase" }}>
          <textPath href={`#${id}`}>{text}</textPath>
        </text>
      </svg>
    </span>
  );
}

/* ---------- depth landmarks ---------- */

export function DiverSticker() {
  return (
    <Die shape={<circle cx="60" cy="60" r="44" />}>
      <circle cx="60" cy="60" r="40" fill={C.sun} />
      <rect x="34" y="46" width="52" height="26" rx="13" fill={C.deep} />
      <rect x="40" y="51" width="18" height="16" rx="7" fill={C.seaglass} />
      <rect x="62" y="51" width="18" height="16" rx="7" fill={C.seaglass} />
      <path d="M86 40 V70 Q86 82 74 82" fill="none" stroke={C.coral} strokeWidth="5" strokeLinecap="round" />
    </Die>
  );
}

export function WhaleSticker() {
  const body = "M10 66 Q20 40 58 42 Q92 44 100 58 L114 50 L110 66 L114 82 L100 74 Q88 86 56 84 Q22 82 10 66 Z";
  return (
    <Die shape={<path d={body} />}>
      <path d={body} fill={C.wetsand} />
      <path d="M22 70 Q56 78 96 68" fill="none" stroke={C.ink} strokeWidth="2.4" opacity=".35" strokeLinecap="round" />
      <circle cx="26" cy="60" r="2.6" fill={C.ink} />
      <path d="M14 64 Q8 62 6 66" fill="none" stroke={C.ink} strokeWidth="2.4" strokeLinecap="round" />
    </Die>
  );
}

export function WreckSticker() {
  return (
    <Die shape={<path d="M8 72 L28 92 H96 L112 64 Z M40 40 H84 V66 H40 Z M54 20 H66 V42 H54 Z" />}>
      <rect x="54" y="20" width="12" height="24" fill={C.coral} />
      <rect x="40" y="40" width="44" height="28" fill={C.shell} stroke={C.ink} strokeWidth="2" />
      <path d="M8 72 L28 92 H96 L112 64 Z" fill={C.ink} />
      <g fill={C.sun}>
        <circle cx="50" cy="54" r="3" />
        <circle cx="62" cy="54" r="3" />
        <circle cx="74" cy="54" r="3" />
      </g>
      <path d="M20 98 Q40 92 60 98 T100 98" fill="none" stroke={C.shallow} strokeWidth="2.4" strokeLinecap="round" />
    </Die>
  );
}

export function SnailfishSticker() {
  const body = "M14 58 Q22 36 52 40 Q80 44 102 56 Q110 60 102 64 Q80 78 52 80 Q22 82 14 58 Z";
  return (
    <Die shape={<path d={body} />}>
      <path d={body} fill={C.pale} />
      <path d="M52 40 Q70 30 96 50" fill="none" stroke={C.coralLight} strokeWidth="3" strokeLinecap="round" opacity=".8" />
      <path d="M52 80 Q70 90 96 66" fill="none" stroke={C.coralLight} strokeWidth="3" strokeLinecap="round" opacity=".8" />
      <circle cx="28" cy="54" r="3.2" fill={C.ink} />
    </Die>
  );
}

export function MountainSticker() {
  // Inverted: the summit points down, into the trench.
  const shape = "M8 24 H112 L86 48 L74 42 L60 104 L46 54 L34 60 Z";
  return (
    <Die shape={<path d={shape} />}>
      <path d={shape} fill={C.deep} />
      <path d="M8 24 H112 L98 36 H22 Z" fill={C.shell} opacity=".9" />
      <path d="M60 104 L54 78" stroke={C.seaglass} strokeWidth="2.4" strokeLinecap="round" />
    </Die>
  );
}

export function SubSticker() {
  return (
    <Die
      shape={
        <>
          <rect x="14" y="26" width="92" height="38" rx="19" />
          <circle cx="60" cy="80" r="20" />
        </>
      }
    >
      <rect x="14" y="26" width="92" height="38" rx="19" fill={C.sun} />
      <path d="M26 45 H94" stroke={C.ink} strokeWidth="2" opacity=".35" />
      <rect x="54" y="60" width="12" height="8" fill={C.ink} />
      <circle cx="60" cy="80" r="17" fill={C.shell} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="60" cy="80" r="6" fill={C.shallow} />
    </Die>
  );
}

/* ---------- the foam cup ---------- */

/** A tapered foam cup with a name written around its middle. */
export function CupArt({ name, id }: { name: string; id: string }) {
  const outline = "M24 22 H96 L86 108 Q85 114 79 114 H41 Q35 114 34 108 Z";
  return (
    <Die viewBox="0 0 120 124" shape={<path d={outline} />} width={7}>
      <path d={outline} fill="#FBF8F2" />
      <path d="M22 18 H98 Q100 18 100 21 V25 Q100 27 98 27 H22 Q20 27 20 25 V21 Q20 18 22 18 Z" fill="#F1ECE2" stroke={C.ink} strokeOpacity=".18" strokeWidth="1.2" />
      <g opacity=".14" fill={C.ink}>
        <circle cx="46" cy="44" r="1.4" />
        <circle cx="72" cy="38" r="1.2" />
        <circle cx="62" cy="96" r="1.3" />
        <circle cx="80" cy="82" r="1" />
        <circle cx="42" cy="88" r="1.1" />
      </g>
      <defs>
        <path id={id} d="M30 70 Q60 78 90 70" />
      </defs>
      <text fill={C.deep} fontSize="13" textAnchor="middle" style={{ fontFamily: "var(--font-display)", fontStyle: "italic" }}>
        <textPath href={`#${id}`} startOffset="50%">
          {name}
        </textPath>
      </text>
      <path d="M40 52 q5-4 10 0 t10 0 10 0 10 0 10 0" fill="none" stroke={C.coral} strokeWidth="2" strokeLinecap="round" opacity=".7" />
    </Die>
  );
}
