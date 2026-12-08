"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Music2, VolumeX } from "lucide-react";
import { dictionaries } from "@/i18n";
import type { Locale, Music } from "@/types";
export const musicSrc = (m?: Music) => (!m ? "" : m.kind === "preset" ? `/music/${m.id}.mp3` : /^(data:audio\/|\/api\/v1\/(media|preview|public)\/)/.test(m.src) ? m.src : "");
export function useMusic(music?: Music) {
  const src = musicSrc(music);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!src) return;
    const a = new Audio(src); a.loop = true; a.volume = 0.55; a.preload = "auto";
    a.onplay = () => setPlaying(true); a.onpause = () => setPlaying(false);
    audio.current = a;
    let resume = false;
    const hide = () => { if (document.hidden) { resume = !a.paused; a.pause(); } else if (resume) a.play().catch(() => {}); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); a.onplay = a.onpause = null; a.pause(); audio.current = null; setPlaying(false); };
  }, [src]);
  const play = useCallback(() => { audio.current?.play().catch(() => setPlaying(false)); }, []);
  const toggle = useCallback(() => { const a = audio.current; if (a) a.paused ? play() : a.pause(); }, [play]);
  return { available: !!src, playing, play, toggle };
}
export function MusicToggle({ music, lang }: { music: ReturnType<typeof useMusic>; lang: Locale }) {
  const t = dictionaries[lang].studio;
  return <button type="button" onClick={music.toggle} aria-pressed={music.playing} aria-label={music.playing ? t.pauseMusic : t.playMusic} title={music.playing ? t.pauseMusic : t.playMusic}
    className="fixed bottom-4 right-4 z-40 grid size-12 place-items-center rounded-full border-2 border-[var(--i-accent)] bg-[var(--i-surface)] text-[var(--i-primary)] shadow-xl">
    {music.playing ? <><span aria-hidden className="absolute inset-0 animate-ping rounded-full border border-[var(--i-accent)] opacity-40" /><Music2 className="size-5" /></> : <VolumeX className="size-5" />}
  </button>;
}
