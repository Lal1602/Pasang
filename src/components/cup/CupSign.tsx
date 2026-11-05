"use client";

import { gsap } from "gsap";
import { useRef, useState, type FormEvent } from "react";
import { cup } from "@/content/copy";
import { setCupName, useCupName } from "@/lib/cup";
import { env } from "@/lib/env";
import { CupArt } from "../stickers/shapes";
import { Lines } from "../ui/text";

/** Shore: write your name on a foam cup that will ride the dive with you. */
export function CupSign() {
  const name = useCupName();
  const [draft, setDraft] = useState<string | null>(null);
  const art = useRef<HTMLDivElement>(null);
  const value = draft ?? name ?? "";
  const shown = value.trim() || cup.placeholder;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setCupName(value);
    setDraft(null);
    if (art.current && !env.reduced) {
      gsap.fromTo(
        art.current,
        { rotate: -8, scale: 1.08 },
        { rotate: 0, scale: 1, duration: 1.1, ease: "elastic.out(1, 0.4)" },
      );
    }
  };

  return (
    <div className="grid grid-cols-1 items-center gap-10 rounded-[2rem] border border-[var(--color-ink)]/15 bg-[var(--color-shell)]/60 p-6 md:grid-cols-12 md:p-10" data-fade="">
      <div className="flex flex-col gap-5 md:col-span-7">
        <p className="mono opacity-70">{cup.kicker}</p>
        <Lines lines={cup.title} as="h3" className="display text-[clamp(2rem,1.4rem+2.6vw,3.6rem)]" />
        <p className="max-w-[32rem] leading-relaxed text-[var(--color-ink-soft)]">{cup.body}</p>
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-2">
            <span className="mono opacity-70">{cup.label}</span>
            <input
              value={value}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={18}
              placeholder={cup.placeholder}
              autoComplete="off"
              className="display h-12 rounded-full border border-[var(--color-ink)]/25 bg-transparent px-5 text-[1.25rem] italic outline-none placeholder:text-[var(--color-ink)]/35 focus-visible:border-[var(--color-coral)]"
            />
          </label>
          <button type="submit" className="mono h-12 rounded-full bg-[var(--color-ink)] px-6 text-[var(--color-shell)]" data-cursor="Sign">
            {cup.sign}
          </button>
        </form>
        <p className="mono text-[var(--color-shallow)]" role="status" aria-live="polite">
          {name && draft === null ? cup.signed : " "}
        </p>
      </div>
      <div className="flex justify-center md:col-span-5">
        <div ref={art} className="w-[min(14rem,60vw)]" aria-hidden="true">
          <CupArt name={shown} id="cup-sign" />
        </div>
      </div>
    </div>
  );
}
