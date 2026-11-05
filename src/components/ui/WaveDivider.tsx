/**
 * The seam between two zones: a wave whose fill is the next zone's colour,
 * drifting sideways on the compositor (transform-only CSS animation).
 */
export function WaveDivider({
  fill,
  className = "",
  flip = false,
  foam,
}: {
  fill: string;
  className?: string;
  flip?: boolean;
  /** Optional thin foam stroke along the crest. */
  foam?: string;
}) {
  const crest = "M0 40 Q75 10 150 40 T300 40 T450 40 T600 40 T750 40 T900 40 T1050 40 T1200 40";
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 h-[clamp(36px,6vw,80px)] overflow-hidden ${className}`}
      style={flip ? { transform: "scaleY(-1)" } : undefined}
      aria-hidden="true"
    >
      <svg
        className="foam-line absolute bottom-0 left-0 h-full w-[200%]"
        viewBox="0 0 1200 80"
        preserveAspectRatio="none"
      >
        <path d={`${crest} V80 H0 Z`} fill={fill} />
        {foam ? <path d={crest} fill="none" stroke={foam} strokeWidth="2" vectorEffect="non-scaling-stroke" /> : null}
      </svg>
    </div>
  );
}
