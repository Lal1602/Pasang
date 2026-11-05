"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, type CSSProperties } from "react";
import { sounding, zones } from "@/content/copy";
import { depth, stopIndexAt, surfaceAt, zoneStops } from "@/lib/depth";
import { env, initEnv } from "@/lib/env";
import { clamp } from "@/lib/math";
import { lenisRef, scroll, scrollToTarget } from "@/lib/scroll";
import { addTick } from "@/lib/ticker";

/**
 * The marks on a sailor's lead line were different materials so they could be
 * told apart by touch in the dark. One per zone after the first, top to bottom.
 */
type Mark = "leather2" | "leather3" | "calico" | "bunting" | "holed" | "serge" | "knots" | "up";
const MARKS: Mark[] = ["leather2", "leather3", "calico", "bunting", "holed", "serge", "knots", "up"];
const TICKS = zones.slice(1);

/** Leadsman's calls for crossing into these zone indices (Sunlight … Abyss). */
const CALL_FROM = 4;
const CALL_TO = 7;
const BOTTOM_AT = 10900;
const REARM_AT = 10800;
const BOTTOM_LABEL = "10,935 m";
/** Weight swing: a damped spring in degrees, kicked by changes in scroll speed. */
const STIFF = 38;
const DAMP = 2.6;
const KICK = 0.9;
const MAX_SWING = 9;
/** Labels never sit closer than this, even when two zones start close together. */
const LABEL_GAP = 20;
/** A click this close to a mark goes to that zone's first line. */
const SNAP = 10;
/** Weight's middle, for drags that start on the line instead of on the weight. */
const WEIGHT_MID = 16;

const fmt = (m: number) => m.toLocaleString("en-US");
const second = (z: (typeof zones)[number]) => (z.depth === "0 m" || z.depth === "↑" ? z.en : z.depth);

function Glyph({ mark }: { mark: Mark }) {
  // 14 × 12 box; the line runs down x = 10.5, so every mark is tied onto it.
  switch (mark) {
    case "leather2":
      return <path d="M9 3.4h3M10.3 3.6Q8.7 6.8 7.6 10.4M10.6 3.6Q9.9 7 9.5 10.6" />;
    case "leather3":
      return <path d="M9 3.2h3M10.2 3.4Q8 6.6 6.4 9.8M10.4 3.4Q9 7 8.1 10.4M10.6 3.4Q10 7.2 9.8 10.8" />;
    case "calico":
      return <rect x="3.5" y="3.5" width="7" height="5" rx="0.6" fill="currentColor" fillOpacity="0.2" />;
    case "bunting":
      return <path d="M10.5 3 3 6l7.5 3Z" fill="var(--color-coral)" stroke="none" />;
    case "holed":
      return <circle cx="7.4" cy="6" r="2.5" strokeWidth="1.6" />;
    case "serge":
      return <path d="M7 3l3 3-3 3-3-3Z" fill="currentColor" fillOpacity="0.55" />;
    case "knots":
      return (
        <g fill="currentColor" stroke="none">
          <circle cx="10.5" cy="4" r="1.6" />
          <circle cx="10.5" cy="8" r="1.6" />
        </g>
      );
    case "up":
      return <path d="M4.5 7.6 7 4.6l2.5 3" />;
  }
}

/**
 * The scrollbar is a lead line. A sounding weight hangs from a cleat under the
 * header and the line pays out as you dive; it swings when the scroll starts
 * or stops, can be dragged to scrub, and calls the depth at each new zone.
 * Writes transforms only when they change; nothing is measured per frame.
 */
export function Sounding() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const rope = useRef<HTMLDivElement>(null);
  const at = useRef<HTMLDivElement>(null);
  const swing = useRef<HTMLDivElement>(null);
  const hit = useRef<HTMLSpanElement>(null);
  const call = useRef<HTMLSpanElement>(null);
  const callA = useRef<HTMLSpanElement>(null);
  const callB = useRef<HTMLSpanElement>(null);
  const puff = useRef<HTMLSpanElement>(null);
  const ticks = useRef<(HTMLSpanElement | null)[]>([]);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    initEnv();
    const el = root.current;
    const tr = track.current;
    const st = strip.current;
    const rp = rope.current;
    const a = at.current;
    const sw = swing.current;
    const h = hit.current;
    const c = call.current;
    const ca = callA.current;
    const cb = callB.current;
    const pf = puff.current;
    if (!el || !tr || !st || !rp || !a || !sw || !h || !c || !ca || !cb || !pf) return;
    const html = document.documentElement;

    // ---- measurement (mount, resize, ScrollTrigger refresh) ----
    let trackTop = 0;
    let H = 1;
    let limit = 1;
    let starts: number[] = [];
    let froms: number[] = [];
    let names: string[] = [];
    let fractions: number[] = [];
    let lastY = -1;

    const place = () => {
      fractions = starts.map((s) => clamp(s / Math.max(1, limit)));
      let prev = -Infinity;
      TICKS.forEach((_, k) => {
        const t = ticks.current[k];
        const l = labels.current[k];
        const f = fractions[k + 1];
        if (!t || !l) return;
        if (f === undefined) {
          t.hidden = true;
          l.hidden = true;
          return;
        }
        const y = f * H;
        const ly = Math.max(y, prev + LABEL_GAP);
        prev = ly;
        t.style.top = `${y.toFixed(1)}px`;
        l.style.top = `${ly.toFixed(1)}px`;
      });
      lastY = -1;
    };

    const measure = () => {
      const r = tr.getBoundingClientRect();
      trackTop = r.top;
      H = Math.max(1, r.height);
      const lenis = lenisRef.current;
      limit = lenis ? lenis.limit : html.scrollHeight - window.innerHeight;
      const stops = zoneStops();
      starts = stops.map((s) => s.start);
      froms = stops.map((s) => s.from);
      names = stops.map((s) => s.zone);
      place();
      if (stops.length) el.dataset.ready = "";
    };

    // ---- the leadsman's call ----
    let open = false;
    let callTimer = 0;
    const say = (top: string, line: string) => {
      if (open) return;
      ca.textContent = top;
      cb.textContent = line;
      c.setAttribute("data-on", "");
      window.clearTimeout(callTimer);
      callTimer = window.setTimeout(() => c.removeAttribute("data-on"), 1800);
    };
    const hush = () => {
      window.clearTimeout(callTimer);
      c.removeAttribute("data-on");
    };
    const touchBottom = () => {
      pf.classList.remove("is-on");
      void pf.offsetWidth; // restart the one-shot animation
      pf.classList.add("is-on");
    };

    // ---- per frame ----
    let theta = 0;
    let omega = 0;
    let shownRot = 0;
    let lastV = 0;
    let lastIdx = -1;
    let armed = true;
    let first = true;
    let tone = "";
    let haul = false;
    /** The weight is showing its "Haul in" pill (hovered at the bottom). */
    let hauling = false;
    let idle = false;
    let lastMove = 0;
    let dragging = false;

    const off = addTick((time, rawDt) => {
      const dt = Math.min(rawDt, 1 / 30);

      // The page can grow without a ScrollTrigger refresh; re-place from cached starts.
      if (Math.abs(scroll.limit - limit) > 2) {
        limit = scroll.limit;
        place();
      }

      const p = clamp(scroll.progress);
      const y = Math.round(p * H);
      if (y !== lastY) {
        lastY = y;
        rp.style.transform = `scaleY(${(y / H).toFixed(4)})`;
        a.style.transform = `translate3d(0, ${y}px, 0)`;
        lastMove = time;
      }

      if (!env.reduced) {
        const v = scroll.velocity;
        omega += (-STIFF * theta - DAMP * omega) * dt + KICK * (v - lastV);
        lastV = v;
        theta += omega * dt;
        if (Math.abs(theta) < 0.01 && Math.abs(omega) < 0.05) theta = omega = 0;
        const rot = MAX_SWING * Math.tanh(theta / MAX_SWING);
        if (Math.abs(rot - shownRot) > 0.02 || (rot === 0 && shownRot !== 0)) {
          shownRot = rot;
          sw.style.transform = `rotate(${rot.toFixed(2)}deg)`;
        }
      }

      // Colour from whatever is under the weight, not under the header.
      const leadView = trackTop + y + WEIGHT_MID;
      const t = stopIndexAt(scroll.y, leadView) === 0 ? "sky" : surfaceAt(scroll.y, leadView);
      if (t !== tone) {
        tone = t;
        el.dataset.tone = t;
      }

      const idx = depth.index;
      if (idx !== lastIdx) {
        const b = Math.max(lastIdx, idx);
        if (lastIdx !== -1 && b >= CALL_FROM && b <= CALL_TO && froms[b] !== undefined) {
          say(sounding.call, `${fmt(froms[b])} m · ${names[idx] ?? ""}`);
        }
        lastIdx = idx;
        ticks.current.forEach((tk, k) => tk?.toggleAttribute("data-passed", k + 1 <= idx));
      }
      if (first) {
        first = false;
        armed = depth.metres < BOTTOM_AT;
      } else if (armed && depth.metres >= BOTTOM_AT) {
        armed = false;
        say(sounding.bottom, BOTTOM_LABEL);
        if (!env.reduced) touchBottom();
      } else if (!armed && depth.metres < REARM_AT) armed = true;

      const nowHaul = p >= 0.985;
      if (nowHaul !== haul) {
        haul = nowHaul;
        if (!haul && hauling) hush();
      }

      if (!env.fine) {
        const nowIdle = !dragging && time - lastMove > 1.6;
        if (nowIdle !== idle) {
          idle = nowIdle;
          el.toggleAttribute("data-idle", idle);
        }
      }
    });

    // ---- pointer: hover, click to sound a zone, drag to scrub ----
    let press: { id: number; onLead: boolean; grab: number; x: number; y: number; lastX: number } | null = null;

    const setOpen = (v: boolean) => {
      if (v === open) return;
      open = v;
      el.toggleAttribute("data-open", v);
      if (v) hush();
    };
    const setNote = (v: boolean) => el.toggleAttribute("data-note", v);
    const over = (n: EventTarget | null) => n instanceof Node && (st.contains(n) || h.contains(n));

    const onStripEnter = () => env.fine && setOpen(true);
    const onStripLeave = (e: PointerEvent) => {
      // Pointer capture on press fires a leave; the release decides instead.
      if (!press && !over(e.relatedTarget)) setOpen(false);
    };
    let releasedAt = 0;
    const onHitEnter = () => {
      // Not right after a drag (capture release re-enters).
      if (!env.fine || dragging || performance.now() - releasedAt < 500) return;
      setOpen(false);
      hush();
      if (haul) {
        // At the bottom the weight offers the way back up, beside itself (a cursor
        // label would be cut off by the screen edge this close to it).
        hauling = true;
        ca.textContent = sounding.haul;
        cb.textContent = sounding.haulTo;
        c.setAttribute("data-on", "");
      } else setNote(true);
    };
    const onHitLeave = (e: PointerEvent) => {
      setNote(false);
      if (hauling) {
        hauling = false;
        hush();
      }
      if (!dragging && st.contains(e.relatedTarget as Node | null)) setOpen(true);
    };

    const toScroll = (clientY: number, grab: number) => clamp((clientY - grab - trackTop) / H) * limit;
    const glide = (target: number) =>
      scrollToTarget(target, { duration: clamp(0.6 + (Math.abs(target - scroll.y) / Math.max(1, limit)) * 2.4, 0.6, 2.6) });
    const scrub = (target: number) => {
      const lenis = lenisRef.current;
      if (lenis) lenis.scrollTo(target, { lerp: 0.2 });
      else window.scrollTo(0, target);
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as Element;
      const onLead = h.contains(target);
      if (!onLead && !st.contains(target)) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      press = {
        id: e.pointerId,
        onLead,
        grab: onLead ? e.clientY - (trackTop + lastY) : WEIGHT_MID,
        x: e.clientX,
        y: e.clientY,
        lastX: e.clientX,
      };
    };
    const onMove = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      if (!dragging && Math.abs(e.clientY - press.y) + Math.abs(e.clientX - press.x) > 3) {
        dragging = true;
        html.setAttribute("data-sounding-drag", "");
        setNote(false);
        if (env.fine) setOpen(true);
        else hush();
      }
      if (!dragging) return;
      scrub(toScroll(e.clientY, press.grab));
      // Pulling the weight sideways sets it swinging.
      if (!env.reduced) omega += (e.clientX - press.lastX) * 6;
      press.lastX = e.clientX;
    };
    const release = (e: PointerEvent, click: boolean) => {
      if (!press || e.pointerId !== press.id) return;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      const wasDrag = dragging;
      const p = press;
      press = null;
      dragging = false;
      releasedAt = performance.now();
      html.removeAttribute("data-sounding-drag");
      if (click && !wasDrag) {
        if (p.onLead) {
          // At the bottom, the weight hauls the line back in.
          if (haul) scrollToTarget(0, { duration: 3.4 });
        } else {
          const yIn = e.clientY - trackTop;
          let best = -1;
          let bestD = SNAP;
          for (let k = 1; k < fractions.length; k++) {
            const d = Math.abs(fractions[k] * H - yIn);
            if (d <= bestD) {
              bestD = d;
              best = k;
            }
          }
          glide(best >= 0 ? starts[best] : clamp(yIn / H) * limit);
        }
      }
      if (!over(document.elementFromPoint(e.clientX, e.clientY))) setOpen(false);
    };
    const onUp = (e: PointerEvent) => release(e, true);
    const onCancel = (e: PointerEvent) => release(e, false);

    st.addEventListener("pointerenter", onStripEnter);
    st.addEventListener("pointerleave", onStripLeave);
    h.addEventListener("pointerenter", onHitEnter);
    h.addEventListener("pointerleave", onHitLeave);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onCancel);

    const ro = new ResizeObserver(measure);
    ro.observe(tr);
    ScrollTrigger.addEventListener("refresh", measure);
    measure();

    return () => {
      off();
      ro.disconnect();
      ScrollTrigger.removeEventListener("refresh", measure);
      window.clearTimeout(callTimer);
      st.removeEventListener("pointerenter", onStripEnter);
      st.removeEventListener("pointerleave", onStripLeave);
      h.removeEventListener("pointerenter", onHitEnter);
      h.removeEventListener("pointerleave", onHitLeave);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onCancel);
      html.removeAttribute("data-sounding-drag");
    };
  }, []);

  return (
    <div ref={root} className="sounding" aria-hidden="true">
      <div ref={strip} className="sounding-strip" data-cursor="" />
      <div ref={track} className="sounding-track">
        <div className="sounding-guide" />
        <div ref={rope} className="sounding-rope" />
        <svg className="sounding-cleat" viewBox="0 0 13 7" width="13" height="7">
          <path d="M1.5 2.2h10M6.5 2.2V7" />
        </svg>

        {TICKS.map((z, k) => (
          <span
            key={z.id}
            className="sounding-tick"
            ref={(n) => {
              ticks.current[k] = n;
            }}
          >
            <svg viewBox="0 0 14 12" width="14" height="12">
              <Glyph mark={MARKS[k]} />
            </svg>
          </span>
        ))}
        {TICKS.map((z, k) => (
          <span
            key={z.id}
            className="sounding-label"
            style={{ "--i": k } as CSSProperties}
            ref={(n) => {
              labels.current[k] = n;
            }}
          >
            {z.id_name}
            <i>{second(z)}</i>
          </span>
        ))}

        <div ref={at} className="sounding-at">
          <div ref={swing} className="sounding-swing">
            <svg className="sounding-weight" viewBox="0 0 12 32" width="12" height="32">
              <circle cx="6" cy="3" r="2.1" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <rect x="5.25" y="4.9" width="1.5" height="2.4" fill="currentColor" />
              <path
                d="M3.7 7h4.6l1.6 20.6q.1 2.4-2.1 2.4H4.2q-2.2 0-2.1-2.4Z"
                fill="currentColor"
                stroke="var(--sounding-halo)"
                strokeWidth="1.4"
                paintOrder="stroke"
              />
              <path d="M4.7 9.2 3.8 26.8" stroke="var(--sounding-hi)" strokeWidth="1" strokeLinecap="round" />
              <ellipse cx="6" cy="29.2" rx="3" ry="0.8" fill="var(--sounding-hi)" />
            </svg>
          </div>
          <span ref={puff} className="sounding-puff" />
          <span ref={call} className="sounding-call">
            <span ref={callA} className="sounding-call-a">
              {sounding.call}
            </span>
            <span ref={callB} className="sounding-call-b" />
          </span>
          <span className="sounding-note">
            <span className="sounding-call-a">{sounding.title}</span>
            <span className="sounding-note-b">{sounding.note}</span>
          </span>
          {/* data-lenis-prevent: Lenis stops its animation on every touchmove it sees, which would cancel the scrub. */}
          <span ref={hit} className="sounding-hit" data-cursor="" data-lenis-prevent="" />
        </div>
      </div>
    </div>
  );
}
