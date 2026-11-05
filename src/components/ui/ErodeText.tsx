"use client";

import { Fragment, useEffect, useRef, type ElementType } from "react";
import { env, initEnv } from "@/lib/env";
import { smoothstep } from "@/lib/math";
import { pointer } from "@/lib/pointer";
import { trackRect } from "@/lib/rect";
import { useTick } from "@/lib/ticker";

/**
 * Letters soften like stones in the surf where the cursor passes: Fraunces'
 * SOFT axis (shape only, no width change → no reflow) plus a slight lift.
 */
export function ErodeText({
  text,
  as: Tag = "span",
  className = "",
  radius = 220,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  radius?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const state = useRef({
    spans: [] as HTMLSpanElement[],
    centers: [] as { x: number; y: number }[],
    rect: null as ReturnType<typeof trackRect> | null,
    soft: new Float32Array(0),
    written: new Float32Array(0),
    on: false,
  });

  useEffect(() => {
    initEnv();
    const el = ref.current;
    if (!el || !env.fine || env.reduced) return;
    const s = state.current;
    s.spans = Array.from(el.querySelectorAll<HTMLSpanElement>(".ch"));
    s.soft = new Float32Array(s.spans.length);
    s.written = new Float32Array(s.spans.length).fill(-1);
    const measure = () => {
      const r = el.getBoundingClientRect();
      s.centers = s.spans.map((sp) => {
        const b = sp.getBoundingClientRect();
        return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 };
      });
    };
    measure();
    document.fonts?.ready.then(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    s.rect = trackRect(el);
    s.on = true;
    return () => {
      s.on = false;
      s.rect?.dispose();
      ro.disconnect();
    };
  }, []);

  useTick((_, dt) => {
    const s = state.current;
    const el = ref.current;
    if (!s.on || !el || !s.rect) return;
    const px = pointer.x - s.rect.box.left;
    const py = pointer.y - s.rect.top();
    const k = Math.min(1, dt * 5);
    for (let i = 0; i < s.spans.length; i++) {
      const c = s.centers[i];
      if (!c) continue;
      const d = Math.hypot(px - c.x, py - c.y);
      const target = 100 * (1 - smoothstep(0, radius, d));
      s.soft[i] += (target - s.soft[i]) * k;
      const v = s.soft[i];
      if (Math.abs(v - s.written[i]) > 1.2) {
        s.written[i] = v;
        const sp = s.spans[i];
        sp.style.fontVariationSettings = `"SOFT" ${v.toFixed(0)}, "WONK" 0`;
        sp.style.transform = `translate3d(0, ${(-v * 0.06).toFixed(2)}px, 0)`;
      }
    }
  }, ref);

  return (
    <Tag ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, w, words) => (
          // Inline-blocks allow a line break between any two of them; keep each word whole
          // and leave the space outside, where the line may break.
          <Fragment key={w}>
            <span className="whitespace-nowrap">
              {Array.from(word).map((ch, i) => (
                <span key={i} className="ch inline-block">
                  {ch}
                </span>
              ))}
            </span>
            {w < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
