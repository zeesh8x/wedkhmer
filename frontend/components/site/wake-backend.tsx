"use client";
import { useEffect } from "react";

/** The free backend tier falls asleep when idle and takes 30-60s to wake. Pinging it the moment
 *  anyone opens any page means it's usually already awake by the time they do something that
 *  needs it (log in, load their weddings), instead of that action itself timing out.
 *  Fire-and-forget: never blocks rendering, never shown to the visitor, errors are swallowed. */
export function WakeBackend() {
  useEffect(() => {
    fetch("/api/v1/health", { cache: "no-store", keepalive: true }).catch(() => {});
  }, []);
  return null;
}
