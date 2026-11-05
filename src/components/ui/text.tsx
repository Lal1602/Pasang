import type { ElementType, ReactNode } from "react";

/**
 * Markup-only text primitives. Their motion is attached by MotionManager,
 * so none of these ship JavaScript of their own.
 */

/** Headline whose lines rise out of a mask when scrolled into view. */
export function Lines({
  lines,
  as: Tag = "h2",
  className = "",
  id,
}: {
  lines: readonly string[];
  as?: ElementType;
  className?: string;
  id?: string;
}) {
  return (
    <Tag className={className} data-lines="" id={id}>
      {lines.map((line, i) => (
        <span key={i} className="line-mask">
          <span className="line">
            {line}
            {i < lines.length - 1 ? " " : ""}
          </span>
        </span>
      ))}
    </Tag>
  );
}

/** Paragraph split into masked lines by SplitText (re-splits on resize). */
export function Reveal({
  children,
  as: Tag = "p",
  className = "",
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
}) {
  return (
    <Tag className={className} data-reveal="">
      {children}
    </Tag>
  );
}

/** Paragraph whose words light up one by one as you scroll through it. */
export function ScrubWords({ text, className = "" }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <p className={className} data-scrub-words="">
      {words.map((w, i) => (
        <span key={i} className="w">
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}

/** Characters that ripple on hover (pure CSS, see .wave-host in globals). */
export function WaveText({ text }: { text: string }) {
  return (
    <>
      <span className="wave-text" aria-hidden="true">
        {Array.from(text).map((ch, i) => (
          <span key={i} style={{ ["--i" as string]: i }}>
            {ch === " " ? " " : ch}
          </span>
        ))}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}

/** A two-column almanac row: mono key, serif value. */
export function FactRow({ facts }: { facts: readonly { k: string; v: string }[] }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-3 border-t border-current/20" data-fade="">
      {facts.map((f, i) => (
        <div key={f.k} className="flex flex-col gap-2 border-b border-current/20 py-4 sm:border-b-0 sm:py-5 sm:pr-6">
          <dt className="mono opacity-70">
            {String(i + 1).padStart(2, "0")} — {f.k}
          </dt>
          <dd className="display text-[clamp(1.25rem,1rem+1vw,1.9rem)] leading-[1.05]">{f.v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Mono zone label: "03 · Pantai / Shore · 0 m". */
export function ZoneLabel({ index, id, en, depth }: { index: number; id: string; en: string; depth: string }) {
  return (
    <p className="mono flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="opacity-70">{String(index).padStart(2, "0")}</span>
      <span className="inline-block h-px w-8 bg-current opacity-40" />
      <span>{id}</span>
      <span className="opacity-70">/ {en}</span>
      <span className="opacity-70">· {depth}</span>
    </p>
  );
}
