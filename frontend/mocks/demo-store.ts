"use client";
/** DEMO PERSISTENCE: browser localStorage stands in for the API until Phases 3-6. */
import { useCallback, useEffect, useState } from "react";
import type { Blessing, Guest, Rsvp } from "@/types";
import { demoBlessings, demoGuests, demoRsvps } from "./wedding";
type State = { guests: Guest[]; rsvps: Rsvp[]; blessings: Blessing[]; wishes: { id: string; name: string; text: string; at: string }[]; favourites: string[] };
const KEY = "wedkhmer-demo-v1";
const initial: State = {
  guests: demoGuests, rsvps: demoRsvps, blessings: demoBlessings, favourites: [],
  wishes: [{ id: "w1", name: "គ្រួសារ ចាន់", text: "សូមជូនពរកូនទាំងពីរ ជួបតែសេចក្ដីសុខ និងសុភមង្គល។", at: "2026-11-28T09:15:00+07:00" }],
};
function read(): State { try { return { ...initial, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return initial; } }
export function useDemoStore() {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setState(read());
    sync(); setReady(true);
    window.addEventListener("storage", sync); window.addEventListener(KEY, sync);
    return () => { window.removeEventListener("storage", sync); window.removeEventListener(KEY, sync); };
  }, []);
  const update = useCallback((fn: (s: State) => Partial<State>) => {
    const cur = read(); const next = { ...cur, ...fn(cur) };
    try { localStorage.setItem(KEY, JSON.stringify(next)); window.dispatchEvent(new Event(KEY)); }
    catch { /* storage blocked: keep in memory */ }
    setState(next);
  }, []);
  const reset = useCallback(() => { try { localStorage.removeItem(KEY); } catch {} setState(initial); window.dispatchEvent(new Event(KEY)); }, []);
  return { ...state, ready, update, reset };
}
