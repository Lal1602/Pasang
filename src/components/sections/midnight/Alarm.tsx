"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { ALARM_SECONDS, deepState } from "@/lib/deep";
import { env, initEnv } from "@/lib/env";

/**
 * The Atolla's "burglar alarm": brushing it (hover), touching it or pressing
 * Enter starts one pinwheel of blue light round its rim (drawn by the
 * creatures canvas). It re-arms once the display has finished. React handlers
 * rather than native listeners, so a tap that lands before the zone has
 * hydrated is replayed, not lost.
 */
export function Alarm({ label, action }: { label: string; action: string }) {
  const busy = useRef(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const ring = () => {
    if (busy.current) return;
    busy.current = true;
    deepState.alarmAt = performance.now() / 1000;
    timer.current = window.setTimeout(() => (busy.current = false), ALARM_SECONDS * 1000);
  };
  const enter = (e: PointerEvent<HTMLButtonElement>) => {
    initEnv();
    if (env.fine && e.pointerType === "mouse") ring();
  };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") ring();
  };

  return (
    <button
      type="button"
      className="atolla-hit"
      aria-label={label}
      data-cursor={action}
      onPointerEnter={enter}
      onPointerDown={down}
      onClick={ring}
    />
  );
}
