"use client";

import { gsap } from "gsap";
import { useEffect, useRef, useState } from "react";
import { zones } from "@/content/copy";
import { setSound } from "@/lib/audio";
import { lenisRef, scroll, scrollToTarget } from "@/lib/scroll";
import { addTick } from "@/lib/ticker";
import { WaveText } from "../ui/text";

const wave = (a: number, b: number) => `M0 ${a} C30 ${b} 70 ${b} 100 ${a} V100 H0 Z`;

export function Header() {
  const [open, setOpen] = useState(false);
  const [sound, setSoundOn] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const openRef = useRef(false);

  // Hide while diving down, return on the way up.
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    let hidden = false;
    let solid = false;
    return addTick(() => {
      if (openRef.current) return;
      // Away from the top the bar gets a soft scrim, so it never reads over the copy.
      if (scroll.y > 200 !== solid) {
        solid = !solid;
        el.toggleAttribute("data-solid", solid);
      }
      const hide = scroll.y > 200 && scroll.velocity > 1.2;
      const show = scroll.y < 200 || scroll.velocity < -1.2;
      if (hide && !hidden) {
        hidden = true;
        gsap.to(el, { yPercent: -130, duration: 0.7, ease: "power3.out", overwrite: true });
      } else if (show && hidden) {
        hidden = false;
        gsap.to(el, { yPercent: 0, duration: 0.7, ease: "power3.out", overwrite: true });
      }
    });
  }, []);

  // Menu: a swell rises from the bottom of the screen, then the links surface.
  useEffect(() => {
    openRef.current = open;
    document.documentElement.toggleAttribute("data-menu", open);
    const o = overlay.current;
    const p = path.current;
    if (!o || !p) return;
    const links = o.querySelectorAll("[data-menu-item]");
    tl.current?.kill();
    if (open) {
      lenisRef.current?.stop();
      o.style.visibility = "visible";
      tl.current = gsap
        .timeline()
        .set(p, { attr: { d: wave(100, 100) } })
        .to(p, { attr: { d: wave(55, 12) }, duration: 0.45, ease: "power2.in" })
        .to(p, { attr: { d: wave(0, 0) }, duration: 0.5, ease: "power2.out" })
        .fromTo(
          links,
          { yPercent: 120, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.045, ease: "expo.out" },
          "-=0.35",
        )
        .add(() => (o.querySelector("a") as HTMLElement | null)?.focus(), "-=0.6");
    } else if (o.style.visibility === "visible") {
      tl.current = gsap
        .timeline({
          onComplete: () => {
            o.style.visibility = "hidden";
            lenisRef.current?.start();
          },
        })
        .to(links, { yPercent: -60, opacity: 0, duration: 0.35, stagger: 0.02, ease: "power2.in" })
        .to(p, { attr: { d: wave(45, 88) }, duration: 0.4, ease: "power2.in" }, "-=0.15")
        .to(p, { attr: { d: wave(100, 100) }, duration: 0.45, ease: "power2.out" });
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    window.setTimeout(() => scrollToTarget(`#${id}`, { duration: 2.2 }), 650);
  };

  const toggleSound = async () => {
    const next = !sound;
    setSoundOn(next);
    await setSound(next);
  };

  return (
    <>
      <header
        ref={bar}
        className="chrome fixed inset-x-0 top-0 z-50 flex items-center justify-between px-[var(--gutter)] py-4 md:py-5"
      >
        <a href="#now" className="wave-host flex items-baseline gap-2" onClick={(e) => {
            e.preventDefault();
            scrollToTarget(0, { duration: 2.4 });
          }} data-cursor="Surface">
          <span className="display display-italic text-[1.6rem] leading-none tracking-tight">
            <WaveText text="Pasang" />
          </span>
          <span className="mono hidden opacity-70 sm:inline">Nº 01</span>
        </a>

        <nav aria-label="Zones" className="hidden items-center gap-7 lg:flex">
          {zones
            .filter((z) => ["pull", "shore", "sunlight", "midnight", "abyss"].includes(z.id))
            .map((z) => (
              <a
                key={z.id}
                href={`#${z.id}`}
                className="wave-host mono"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget(`#${z.id}`, { duration: 2 });
                }}
              >
                <WaveText text={z.en} />
              </a>
            ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={sound}
            className="mono flex h-10 items-center gap-2 rounded-full px-3"
            data-cursor={sound ? "Hush" : "Listen"}
          >
            <span className={`sound-bars ${sound ? "is-on" : ""}`} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="hidden sm:inline">{sound ? "Sound on" : "Sound off"}</span>
            <span className="sr-only sm:hidden">Sound</span>
          </button>
          <button
            ref={menuBtn}
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="menu"
            className="menu-btn mono flex h-10 items-center gap-3 rounded-full px-4"
          >
            <span>{open ? "Close" : "Menu"}</span>
            <span className={`menu-icon ${open ? "is-open" : ""}`} aria-hidden="true">
              <i />
              <i />
            </span>
          </button>
        </div>
      </header>

      <div
        ref={overlay}
        id="menu"
        role="dialog"
        aria-modal="true"
        aria-label="Zones"
        className="fixed inset-0 z-[45] text-[var(--color-ink)]"
        style={{ visibility: "hidden" }}
      >
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path ref={path} d={wave(100, 100)} fill="var(--color-sand)" />
        </svg>
        <div className="relative flex h-full flex-col justify-center px-[var(--gutter)] pt-20 pb-10">
          <ol className="grid gap-1 md:gap-0">
            {zones.map((z, i) => (
              <li key={z.id} className="overflow-hidden">
                <a
                  href={`#${z.id}`}
                  data-menu-item=""
                  onClick={(e) => {
                    e.preventDefault();
                    go(z.id);
                  }}
                  className="wave-host group flex items-baseline gap-4 border-b border-[var(--color-ink)]/10 py-1.5 md:gap-8"
                  tabIndex={open ? 0 : -1}
                >
                  <span className="mono w-6 opacity-60">{String(i + 1).padStart(2, "0")}</span>
                  <span className="display text-[clamp(1.9rem,5.4vh,4.2rem)] leading-[1.05] transition-[font-variation-settings] duration-500 group-hover:[font-variation-settings:'SOFT'_100,'WONK'_1]">
                    {z.id_name}
                  </span>
                  <span className="mono ml-auto hidden opacity-70 sm:inline">{z.en}</span>
                  <span className="mono w-28 text-right opacity-70">{z.depth}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}
