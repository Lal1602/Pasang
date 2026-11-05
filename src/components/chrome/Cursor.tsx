"use client";

import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import { stopIndexAt, surfaceAt } from "@/lib/depth";
import { byTier, env, initEnv } from "@/lib/env";
import { oceanState } from "@/lib/ocean-state";
import { pointer } from "@/lib/pointer";
import { scroll } from "@/lib/scroll";
import { addTick } from "@/lib/ticker";

const BUBBLES = 10;
const RIPPLES = 6;
/** The lens is a 96 px box; its words run round a circle of this radius. */
const TEXT_R = 34;
const TEXT_LEN = 2 * Math.PI * TEXT_R;
/** About this many characters fill the circle, whatever the word. */
const TEXT_CHARS = 26;
const TEXT_FIELD =
  "input:not([type=button]):not([type=submit]):not([type=reset]):not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color]):not([type=file]), textarea, [contenteditable=''], [contenteditable='true']";
const TARGETS = "[data-cursor], a[href], button, select, label, summary, [role='slider'], [role='button']";
/** A hint already shown is shown again only after this long. */
const HINT_AGAIN_MS = 6000;
const HINT_MS = 2200;

/** "pull" → "PULL · PULL · PULL · PULL · ", sized so every word fills the circle evenly. */
const ringText = (word: string) => {
  const w = word.toUpperCase();
  return `${w} · `.repeat(Math.max(2, Math.round(TEXT_CHARS / (w.length + 3))));
};

/**
 * A drop of water for a cursor. A dot sits exactly on the pointer; a thin ring
 * follows it, stretching along the way it moves and wobbling round again when
 * it stops. Over a control the ring swells into a lens with the action written
 * round its rim; a click sends out ripples. Big interactive areas get a brief
 * hint instead of a lens, and the midnight zone turns the dot into an ember.
 * The colour follows whatever is under the pointer. Fine pointers only.
 */
export function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const follow = useRef<HTMLDivElement>(null);
  const squash = useRef<HTMLDivElement>(null);
  const words = useRef<SVGTextPathElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const bubbles = useRef<HTMLDivElement>(null);
  const ripples = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initEnv();
    const el = root.current;
    const d = dot.current;
    const f = follow.current;
    const sq = squash.current;
    const tp = words.current;
    const h = hint.current;
    const b = bubbles.current;
    const r = ripples.current;
    if (!env.fine || !el || !d || !f || !sq || !tp || !h || !b || !r) return;
    const html = document.documentElement;
    html.dataset.customCursor = "";

    // ---- what is under the pointer ----
    let state = "";
    let label = "";
    let hintOn = "";
    let lastShown = "";
    let lastShownAt = -Infinity;
    let hintTimer = 0;
    let lastEl: Element | null = null;
    let hover: Element | null = null;

    const setState = (v: string) => {
      if (v === state) return;
      state = v;
      el.dataset.state = v;
    };
    const setLabel = (v: string) => {
      if (!v || v === label) return;
      label = v;
      tp.textContent = ringText(v);
    };
    const setHint = (v: string) => {
      if (v === hintOn) return;
      hintOn = v;
      window.clearTimeout(hintTimer);
      if (!v) {
        h.removeAttribute("data-on");
        return;
      }
      const now = performance.now();
      if (v === lastShown && now - lastShownAt < HINT_AGAIN_MS) return;
      lastShown = v;
      lastShownAt = now;
      h.textContent = v;
      h.setAttribute("data-on", "");
      hintTimer = window.setTimeout(() => h.removeAttribute("data-on"), HINT_MS);
    };

    const resolve = (target: Element | null, force = false) => {
      if (target === lastEl && !force) return;
      lastEl = target;
      if (!target) {
        setState("default");
        setHint("");
        return;
      }
      // Text fields get the real I-beam back (see CSS); the drop steps aside.
      if (target.closest(TEXT_FIELD)) {
        setState("text");
        setHint("");
        return;
      }
      const control = target.closest(TARGETS);
      if (control) {
        const word = control.getAttribute("data-cursor") ?? "";
        setLabel(word);
        setState(word ? "label" : "link");
        setHint("");
        return;
      }
      setState(target.closest("[data-cursor-mode]")?.getAttribute("data-cursor-mode") ?? "default");
      setHint(target.closest("[data-cursor-hint]")?.getAttribute("data-cursor-hint") ?? "");
    };

    // ---- motion ----
    let shown = false;
    let inWindow = true;
    let lastPX = NaN;
    let lastPY = NaN;
    let fx = 0;
    let fy = 0;
    let speed = 0;
    let angle = 0;
    let s = 1;
    let sv = 0;
    let shownS = 1;
    let shownA = 0;
    let settled = true;
    let tone = "";
    let hitY = scroll.y;
    let hitT = 0;
    const trail = !env.reduced && byTier(true, true, false);
    const pool = Array.from(b.children) as HTMLElement[];
    const rings = Array.from(r.children) as HTMLElement[];
    let nextBubble = 0;
    let nextRing = 0;
    let lastSpawn = 0;

    const off = addTick((time, rawDt) => {
      const visible = pointer.active && pointer.type !== "touch" && inWindow;
      if (visible !== shown) {
        shown = visible;
        el.toggleAttribute("data-visible", visible);
        if (visible) {
          // Appear where the pointer is, not flying in from the last spot.
          fx = pointer.x;
          fy = pointer.y;
          settled = false;
        }
      }
      if (!shown) return;
      const dt = Math.min(rawDt, 1 / 30);
      const px = pointer.x;
      const py = pointer.y;

      const moved = px !== lastPX || py !== lastPY;
      if (moved) {
        lastPX = px;
        lastPY = py;
        d.style.transform = `translate3d(${px}px, ${py}px, 0)`;
        settled = false;
      }

      if (!settled) {
        const k = env.reduced ? 1 : 1 - Math.exp(-dt * 14);
        const nx = fx + (px - fx) * k;
        const ny = fy + (py - fy) * k;
        const vx = (nx - fx) / dt;
        const vy = (ny - fy) / dt;
        fx = Math.abs(px - nx) < 0.05 ? px : nx;
        fy = Math.abs(py - ny) < 0.05 ? py : ny;
        speed = Math.hypot(vx, vy);
        if (speed > 30) angle = Math.atan2(vy, vx);
        f.style.transform = `translate3d(${fx.toFixed(2)}px, ${fy.toFixed(2)}px, 0)`;

        // Surface tension: stretch along the motion, then wobble round again.
        if (!env.reduced) {
          const stretchy = state === "default" || state === "link";
          const goal = stretchy ? 1 + Math.min(speed / 2400, 0.45) : 1;
          sv += ((goal - s) * 300 - sv * 20) * dt;
          s += sv * dt;
          if (Math.abs(s - shownS) > 0.002 || (Math.abs(s - 1) > 0.01 && Math.abs(angle - shownA) > 0.03)) {
            shownS = s;
            shownA = angle;
            sq.style.transform = `rotate(${angle.toFixed(3)}rad) scale(${s.toFixed(3)}, ${(1 / s).toFixed(3)})`;
          }
        }
        if (fx === px && fy === py && Math.abs(s - 1) < 0.002 && Math.abs(sv) < 0.01) {
          settled = true;
          speed = 0;
          if (shownS !== 1) {
            s = shownS = 1;
            sv = 0;
            sq.style.transform = "";
          }
        }
      }

      // A few bubbles shed on quick flicks (pointer.v* keeps its last value, so only while moving).
      if (trail && moved && Math.hypot(pointer.vx, pointer.vy) > 22 && time - lastSpawn > 0.07) {
        lastSpawn = time;
        const bubble = pool[nextBubble];
        nextBubble = (nextBubble + 1) % BUBBLES;
        const size = 4 + Math.random() * 8;
        gsap.killTweensOf(bubble);
        gsap.fromTo(
          bubble,
          { x: px, y: py, width: size, height: size, opacity: 0.6, scale: 0.4 },
          {
            x: px + (Math.random() - 0.5) * 40 - pointer.vx * 0.6,
            y: py - 40 - Math.random() * 50,
            scale: 1,
            opacity: 0,
            duration: 1 + Math.random() * 0.5,
            ease: "power2.out",
          },
        );
      }

      // Colour from what is under the pointer, not under the header.
      let t = oceanState.held ? "light" : surfaceAt(scroll.y, py);
      if (!oceanState.held && stopIndexAt(scroll.y, py) === 0 && oceanState.heroWater > 0 && scroll.y + py > oceanState.heroWater) t = "dark";
      if (t !== tone) {
        tone = t;
        el.dataset.tone = t;
      }

      // Content scrolling under a still pointer fires no pointerover; look again now and then.
      if (scroll.y !== hitY && time - hitT > 0.12) {
        hitY = scroll.y;
        hitT = time;
        hover = document.elementFromPoint(px, py);
        resolve(hover);
      }
    });

    // ---- events ----
    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hover = e.target as Element;
      resolve(hover);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      el.setAttribute("data-pressed", "");
      if (env.reduced || e.button !== 0) return;
      // Two rings from the point of the click, the second wider and slower.
      for (let i = 0; i < 2; i++) {
        const ring = rings[nextRing];
        nextRing = (nextRing + 1) % RIPPLES;
        gsap.killTweensOf(ring);
        gsap.fromTo(
          ring,
          { x: e.clientX, y: e.clientY, scale: 0.08, opacity: i ? 0.5 : 0.85 },
          { scale: i ? 1 : 0.62, opacity: 0, duration: i ? 1.3 : 0.95, delay: i * 0.07, ease: "sine.out" },
        );
      }
    };
    const up = () => el.removeAttribute("data-pressed");
    const leave = () => (inWindow = false);
    const enter = () => (inWindow = true);
    // Labels that change while hovered (Play → Stop, Listen → Hush) are read again.
    const mo = new MutationObserver(() => resolve(hover, true));
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-cursor"] });

    document.addEventListener("pointerover", over, { passive: true });
    html.addEventListener("pointerleave", leave);
    html.addEventListener("pointerenter", enter);
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    return () => {
      off();
      mo.disconnect();
      window.clearTimeout(hintTimer);
      delete html.dataset.customCursor;
      document.removeEventListener("pointerover", over);
      html.removeEventListener("pointerleave", leave);
      html.removeEventListener("pointerenter", enter);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div ref={root} className="cursor" data-state="default" aria-hidden="true">
      <div ref={bubbles}>
        {Array.from({ length: BUBBLES }, (_, i) => (
          <div key={i} className="cursor-bubble" />
        ))}
      </div>
      <div ref={ripples}>
        {Array.from({ length: RIPPLES }, (_, i) => (
          <div key={i} className="cursor-ripple" />
        ))}
      </div>
      <div ref={follow} className="cursor-follow">
        <div ref={squash} className="cursor-squash">
          <div className="cursor-ring" />
        </div>
        <div className="cursor-lens">
          <svg className="cursor-lens-words" viewBox="0 0 96 96" width="96" height="96">
            <defs>
              <path id="cursor-lens-path" d={`M${48 - TEXT_R} 48a${TEXT_R} ${TEXT_R} 0 1 1 ${TEXT_R * 2} 0a${TEXT_R} ${TEXT_R} 0 1 1 ${-TEXT_R * 2} 0`} />
            </defs>
            <text>
              <textPath ref={words} href="#cursor-lens-path" textLength={TEXT_LEN.toFixed(1)} lengthAdjust="spacing" />
            </text>
          </svg>
        </div>
        <span ref={hint} className="cursor-hint" />
      </div>
      <div ref={dot} className="cursor-dot">
        <span className="cursor-dot-core" />
      </div>
    </div>
  );
}
