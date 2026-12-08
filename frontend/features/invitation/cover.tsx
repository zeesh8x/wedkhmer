/* eslint-disable @next/next/no-img-element */
import type { Locale, Template, Wedding } from "@/types";
import { dictionaries } from "@/i18n";
import { formatDate, num } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { coverPhoto, inviteLine, mainDate, names, themeVars, withDesign } from "./model";
import { Corner, Divider } from "./ornaments";

/** The invitation's front. Sized entirely in container units, so one component serves thumbnails and full screens. */
export function Cover({ wedding: w, template: base, lang, className }: { wedding: Wedding; template: Template; lang: Locale; className?: string }) {
  const template = withDesign(base, w);
  const t = dictionaries[lang];
  const { layout, ornament, khmerNames } = template.config;
  const n = names(w, lang);
  const other = w.language === "both" ? names(w, lang === "km" ? "en" : "km") : null;
  const date = formatDate(mainDate(w), lang);
  const photo = coverPhoto(w, template);
  const longest = Math.max(n.bride.length, n.groom.length);
  const k = longest > 22 ? 0.55 : longest > 14 ? 0.7 : longest > 9 ? 0.85 : 1;
  const nameFont = lang === "km" ? (khmerNames === "moul" ? "font-moul" : "font-khmer-serif") : "font-display";
  const sz = (v: number) => ({ fontSize: `${v * k * (lang === "km" ? 0.82 : 1)}cqw` });
  const Names = ({ size = 13, inline = false, className = "" }) => (
    <h2 className={cn(nameFont, "text-[var(--i-primary)] [overflow-wrap:anywhere]", lang === "km" ? "leading-[1.75]" : "leading-[1.02]", className)} style={sz(size)}>
      <span className={inline ? "" : "block"}>{n.bride}</span>
      <span className={cn("text-[var(--i-accent)]", inline ? "mx-[.3em]" : "block")} style={{ fontSize: ".52em" }}>{lang === "km" ? t.inv.and : "&"}</span>
      <span className={inline ? "" : "block"}>{n.groom}</span>
    </h2>
  );
  const small = (extra = "") => cn("text-[3.5cqw] leading-[1.8]", extra);
  const Line = () => <p className={small("opacity-85")}>{inviteLine(t, w.type)}</p>;
  const DateLine = ({ className = "" }) => (date ? <p className={small(className)}>{date}</p> : null);
  const Second = () => other && <p className={cn("text-[3.6cqw] opacity-75", lang === "km" ? "font-display tracking-wide" : "font-khmer-serif")}>{other.bride} {lang === "km" ? "&" : "និង"} {other.groom}</p>;
  const Orn = ({ className = "w-[46cqw]" }) => <Divider kind={ornament} className={cn("mx-auto text-[var(--i-accent)]", className)} />;
  const corners = (size = "w-[24cqw]") => ["left-[4cqw] top-[4cqw]", "right-[4cqw] top-[4cqw] -scale-x-100", "left-[4cqw] bottom-[4cqw] -scale-y-100", "right-[4cqw] bottom-[4cqw] -scale-100"].map((p) => <Corner key={p} kind={ornament} className={cn("pointer-events-none absolute text-[var(--i-accent)]", size, p)} />);
  const Img = ({ className = "", src = photo }) => <img src={src} alt="" className={cn("object-cover", className)} />;
  const center = "absolute inset-0 flex flex-col items-center justify-center text-center";
  const initials = [n.bride, n.groom].map((s) => Array.from(new Intl.Segmenter(lang).segment(s))[0]?.segment ?? "");

  return (
    <div className={cn("relative aspect-[5/7] w-full overflow-hidden bg-[var(--i-bg)] text-[var(--i-ink)]", className)} style={{ ...themeVars(template, w.colors, w.design), containerType: "inline-size" }}>
      {layout === "gate" && <>
        <div className="absolute inset-[3cqw] border border-[var(--i-accent)] opacity-70" /><div className="absolute inset-[5cqw] border border-[var(--i-accent)] opacity-30" />
        {corners()}
        <div className={cn(center, "gap-[3cqw] px-[12cqw]")}><Orn /><Line /><Names size={13} /><Second /><Orn className="w-[34cqw] rotate-180" /><DateLine className="text-[var(--i-primary)]" /></div>
      </>}
      {layout === "arch" && <div className="flex h-full flex-col items-center px-[9cqw] pt-[9cqw] text-center">
        <div className="relative w-[66cqw] shrink-0">
          <svg aria-hidden viewBox="0 0 100 124" className="absolute -inset-[3cqw] h-[calc(100%+6cqw)] w-[calc(100%+6cqw)] text-[var(--i-accent)]" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth=".6"><path d="M1 124V50C1 22 36 20 50 1C64 20 99 22 99 50V124" /></svg>
          <Img className="h-[72cqw] w-full [clip-path:polygon(50%_0,60%_9%,76%_15%,90%_23%,98%_32%,100%_42%,100%_100%,0_100%,0_42%,2%_32%,10%_23%,24%_15%,40%_9%)]" />
        </div>
        <div className="flex flex-1 flex-col justify-center gap-[1.5cqw] pb-[5cqw]"><Orn className="w-[40cqw]" /><Names size={10.5} inline /><DateLine /><Second /></div>
      </div>}
      {layout === "column" && <>
        <div className="absolute inset-y-0 left-0 w-[17cqw] bg-[var(--i-primary)]">
          <div className="flex h-full flex-col items-center justify-around text-[var(--i-accent)]">{Array.from({ length: 6 }, (_, i) => <Divider key={i} kind={ornament} className="w-[24cqw] shrink-0 -rotate-90" />)}</div>
        </div>
        <div className="absolute inset-y-0 left-[17cqw] right-0 flex flex-col justify-center gap-[4cqw] pl-[8cqw] pr-[6cqw]">
          <Img className="h-[46cqw] w-full rounded-t-full" /><Line /><Names size={12} /><Second /><div className="h-px w-[20cqw] bg-[var(--i-accent)]" /><DateLine />
        </div>
      </>}
      {layout === "split" && <>
        <Img className="absolute inset-y-0 right-0 h-full w-[52%]" />
        <div className="absolute inset-y-0 left-0 flex w-[62%] flex-col justify-between py-[9cqw] pl-[7cqw]">
          <p className="max-w-[34cqw] text-[3.4cqw] leading-[1.8] opacity-85">{inviteLine(t, w.type)}</p>
          <div className="bg-[var(--i-surface)] py-[5cqw] pl-[4cqw] pr-[3cqw] shadow-xl"><Names size={10.5} /></div>
          <div className="max-w-[36cqw] space-y-[2cqw]"><div className="h-px w-[14cqw] bg-[var(--i-accent)]" /><DateLine /><Second /></div>
        </div>
      </>}
      {layout === "fullbleed" && <>
        <Img className="absolute inset-0 h-full w-full" /><div className="absolute inset-0" style={{ background: "linear-gradient(to top, var(--i-bg) 22%, transparent 68%)" }} />
        <div className="absolute inset-[4cqw] border border-[var(--i-accent)] opacity-50" />
        <div className="absolute inset-x-0 bottom-0 space-y-[2cqw] px-[10cqw] pb-[11cqw]"><Line /><Names size={13} /><Orn className="!mx-0 w-[38cqw]" /><DateLine /><Second /></div>
      </>}
      {layout === "medallion" && <>
        {corners("w-[30cqw]")}
        <div className={cn(center, "gap-[3.5cqw] px-[9cqw]")}>
          <div className="relative grid size-[48cqw] place-items-center rounded-full border-2 border-[var(--i-accent)]">
            <div className="absolute inset-[2cqw] rounded-full border border-dashed border-[var(--i-accent)]" /><div className="absolute inset-[4.5cqw] rounded-full border border-[var(--i-accent)] opacity-50" />
            <p className={cn(nameFont, "flex items-center gap-[2cqw] text-[var(--i-primary)]")} style={{ fontSize: lang === "km" ? "9cqw" : "13cqw" }}><span>{initials[0]}</span><span className="h-[16cqw] w-px rotate-[20deg] bg-[var(--i-accent)]" /><span>{initials[1]}</span></p>
          </div>
          <Line /><Names size={9} inline /><Orn className="w-[40cqw]" /><DateLine /><Second />
        </div>
      </>}
      {layout === "bloom" && <>
        {corners("w-[40cqw]")}
        <div className={cn(center, "gap-[3cqw] px-[10cqw]")}>
          <div className="rounded-full border border-[var(--i-accent)] p-[2cqw]"><Img className="size-[50cqw] rounded-full" /></div>
          <Line /><Names size={11} inline /><Orn className="w-[40cqw]" /><DateLine /><Second />
        </div>
      </>}
      {layout === "portraits" && <div className="flex h-full flex-col justify-center gap-[5cqw] px-[7cqw] text-center">
        <Orn />
        <div className="grid grid-cols-2 gap-[4cqw]">
          {(["bride", "groom"] as const).map((r, i) => <figure key={r}><Img src={w.photos.find((p) => p.role === r)?.src ?? `/samples/portrait-${r}.jpg`} className={cn("aspect-[3/4] w-full", i ? "rounded-b-full" : "rounded-t-full")} />
            <figcaption className={cn(nameFont, "mt-[3cqw] text-[var(--i-primary)] [overflow-wrap:anywhere]", lang === "km" && "leading-[1.8]")} style={sz(8)}>{n[r]}</figcaption></figure>)}
        </div>
        <Line /><DateLine /><Second />
      </div>}
      {layout === "type" && <div className="flex h-full flex-col justify-between p-[9cqw]">
        <p className="max-w-[55cqw] text-[3.5cqw] leading-[1.8]">{inviteLine(t, w.type)}</p>
        <Names size={19} />
        <div className="flex items-end justify-between gap-[4cqw] border-t border-current pt-[4cqw]"><DateLine /><Second /></div>
      </div>}
      {layout === "marquee" && <div className="flex h-full flex-col text-center">
        <div className="relative h-[46cqw] shrink-0"><Img className="h-full w-full" /></div>
        <div className="border-y border-[var(--i-accent)] bg-[var(--i-surface)] py-[3cqw]">
          <p className="font-display leading-none text-[var(--i-primary)]" style={{ fontSize: "17cqw" }}>{mainDate(w) ? `${num(+mainDate(w).slice(8), lang)}.${num(+mainDate(w).slice(5, 7), lang)}.${num(+mainDate(w).slice(2, 4), lang)}` : "·"}</p>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-[2.5cqw] px-[8cqw]"><Line /><Names size={9.5} inline /><Orn className="w-[40cqw]" /><DateLine /><Second /></div>
      </div>}
    </div>
  );
}
