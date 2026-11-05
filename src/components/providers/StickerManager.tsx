"use client";

import { gsap } from "gsap";
import type { Draggable as DraggableT } from "gsap/Draggable";
import { useEffect } from "react";
import { env, initEnv } from "@/lib/env";
import { isHydrated } from "@/lib/hydrated";

/**
 * Makes every [data-sticker] draggable and throwable — lazily. Draggable and
 * Inertia are fetched on idle (download + eval only), and a sticker's
 * Draggable is created in the capture phase of its first press, so the same
 * press goes on to start the drag. No up-front setup cost for stickers nobody
 * touches. A tap (press with no drag) dispatches `sticker:tap`.
 */
export function StickerManager() {
  useEffect(() => {
    initEnv();
    let cancelled = false;
    let Drag: typeof DraggableT | null = null;
    const made = new WeakSet<HTMLElement>();
    const instances: DraggableT[] = [];

    const load = () =>
      Promise.all([import("gsap/Draggable"), import("gsap/InertiaPlugin")]).then(
        ([{ Draggable }, { InertiaPlugin }]) => {
          if (cancelled) return;
          gsap.registerPlugin(Draggable, InertiaPlugin);
          Drag = Draggable;
        },
      );

    const create = (D: typeof DraggableT, el: HTMLElement) => {
      made.add(el);
      const bounds =
        el.closest<HTMLElement>("[data-sticker-bounds]") ?? el.closest<HTMLElement>("section, footer") ?? undefined;
      const tilt = gsap.quickTo(el, "rotation", { duration: 0.6, ease: "power3" });
      const [d] = D.create(el, {
        type: "x,y",
        bounds,
        inertia: !env.reduced,
        edgeResistance: 0.85,
        minimumMovement: 5,
        zIndexBoost: true,
        onPress() {
          gsap.to(el, { scale: 1.08, duration: 0.35, ease: "power3.out" });
        },
        onRelease() {
          gsap.to(el, { scale: 1, duration: 0.9, ease: "elastic.out(1, 0.45)" });
        },
        onDrag(this: DraggableT) {
          tilt(gsap.utils.clamp(-20, 20, this.deltaX * 1.4));
        },
        onThrowUpdate(this: DraggableT) {
          tilt(gsap.utils.clamp(-20, 20, this.deltaX * 1.4));
        },
        onDragEnd() {
          tilt(0);
        },
        onThrowComplete() {
          tilt(0);
        },
        onClick() {
          el.dispatchEvent(new CustomEvent("sticker:tap", { bubbles: true }));
        },
      });
      instances.push(d);
    };

    // Capture phase: the Draggable exists before the event reaches the sticker,
    // so its own pointerdown listener receives this very press. A sticker React
    // hasn't hydrated yet is left alone (Draggable would write its styles).
    const onDown = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-sticker]");
      if (!el || made.has(el) || !isHydrated(el)) return;
      if (Drag) create(Drag, el);
      else void load();
    };
    document.addEventListener("pointerdown", onDown, true);

    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => void load(), { timeout: 3000 })
      : window.setTimeout(() => void load(), 1500);

    return () => {
      cancelled = true;
      document.removeEventListener("pointerdown", onDown, true);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      instances.forEach((d) => d.kill());
    };
  }, []);

  return null;
}
