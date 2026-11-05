import { Suspense } from "react";
import { ret, site, zones } from "@/content/copy";
import { BadgeSticker, ShellSticker } from "../stickers/shapes";
import { MoonSticker } from "../stickers/LiveStickers";
import { Sticker } from "../stickers/Sticker";
import { ErodeText } from "../ui/ErodeText";
import { WaveText, ZoneLabel } from "../ui/text";
import { CupSouvenir } from "../cup/CupSouvenir";
import { NextTurn, ReturnActions } from "./return/ReturnActions";

/** 09 · Kembali — the way back up, and who made this. */
export function Return() {
  const z = zones[8];
  return (
    <footer
      id="return"
      className="zone relative overflow-hidden bg-[var(--color-trench)] pb-20 pt-[clamp(6rem,14vw,12rem)] text-[var(--color-shell)] lg:pb-8"
      suppressHydrationWarning
      data-depth-from="10935"
      data-depth-to="10935"
      data-zone={z.id_name}
      data-zone-en={z.en}
      data-theme="dark"
    >
      <div className="wrap grid-12 relative gap-y-12">
        <div className="col-span-12 lg:col-span-10 lg:col-start-2">
          <ZoneLabel index={9} id={z.id_name} en={z.en} depth={z.depth} />
        </div>
        <div className="col-span-12 lg:col-span-10 lg:col-start-2">
          <h2 className="display text-[clamp(2.8rem,1.2rem+6.4vw,9rem)] leading-[0.95]" data-fade="">
            <ErodeText text={ret.turnPrefix} className="block" />
            <span className="display-italic block">
              <NextTurn />.
            </span>
          </h2>
          <p className="lede mt-6 max-w-[28rem] opacity-80" data-fade="">
            {ret.turnSuffix}
          </p>
        </div>
        <div className="col-span-12 lg:col-span-10 lg:col-start-2" data-fade="">
          <ReturnActions />
        </div>
      </div>

      <div className="wrap mt-[clamp(4rem,9vw,7rem)]">
        <div className="lg:mx-[8.33%]">
          <Suspense fallback={null}>
            <CupSouvenir />
          </Suspense>
        </div>
      </div>

      <div className="wrap mt-[clamp(4rem,9vw,7rem)]">
        <div className="grid gap-6 border-t border-[var(--color-shell)]/15 pt-6 md:grid-cols-3 md:items-end">
          <p className="display text-[1.6rem] leading-none">
            {ret.made}{" "}
            <a href={`mailto:${site.email}`} className="wave-host display-italic underline decoration-1 underline-offset-4">
              <WaveText text={site.author} />
            </a>
          </p>
          <p className="mono opacity-70 md:col-span-1">{ret.sources}</p>
          <div className="mono flex gap-6 md:justify-end">
            <a href={site.github} target="_blank" rel="noreferrer" className="wave-host">
              <WaveText text="GitHub ↗" />
            </a>
            <span className="opacity-70">© 2026 {site.name}</span>
          </div>
        </div>
      </div>

      <Sticker className="right-[8%] top-[10%] hidden md:block" size="clamp(5rem,8vw,7.5rem)" rotate={10} bob={7}>
        <MoonSticker />
      </Sticker>
      <Sticker className="right-[26%] top-[38%] hidden lg:block" size="6rem" rotate={-14}>
        <BadgeSticker id="badge-return" text="See you at high water · Pasang · " tone="#D9765A" />
      </Sticker>
      <Sticker className="right-[44%] top-[7%] hidden md:block" size="clamp(3.4rem,5vw,4.6rem)" rotate={18}>
        <ShellSticker />
      </Sticker>
    </footer>
  );
}
