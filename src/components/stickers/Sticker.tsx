import type { CSSProperties, ReactNode } from "react";

type StickerProps = {
  children?: ReactNode;
  /** A PNG/WebP sticker from /public/stickers instead of inline SVG art. */
  src?: string;
  className?: string;
  /** CSS width, e.g. "clamp(4rem, 9vw, 8rem)". */
  size: string;
  rotate?: number;
  /** Idle bobbing; the number is the cycle length in seconds. */
  bob?: number;
  bobDelay?: number;
  /** Draggable with inertia (wired up lazily by StickerManager). */
  drag?: boolean;
  style?: CSSProperties;
  /** Extra data attributes, e.g. for the tide pool. */
  data?: Record<string, string>;
};

/**
 * Positioning + interaction shell for a sticker. Purely presentational markup;
 * dragging, throwing and tapping are attached by StickerManager after idle.
 */
export function Sticker({
  children,
  src,
  className = "",
  size,
  rotate = 0,
  bob,
  bobDelay = 0,
  drag = true,
  style,
  data,
}: StickerProps) {
  const dataAttrs = Object.fromEntries(Object.entries(data ?? {}).map(([k, v]) => [`data-${k}`, v]));
  return (
    <div
      className={`sticker ${className}`}
      data-sticker={drag ? "" : undefined}
      data-bob={bob ? "" : undefined}
      data-cursor={drag ? "Drag" : undefined}
      aria-hidden="true"
      style={
        {
          width: size,
          rotate: `${rotate}deg`,
          "--bob-dur": bob ? `${bob}s` : undefined,
          "--bob-delay": `${bobDelay}s`,
          ...style,
        } as CSSProperties
      }
      {...dataAttrs}
    >
      <span className="sticker-inner">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- decorative, sized by the wrapper
          <img src={src} alt="" draggable={false} loading="lazy" style={{ width: "100%", height: "auto" }} />
        ) : (
          children
        )}
      </span>
    </div>
  );
}
