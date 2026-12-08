"use client";
import { useEffect, useState } from "react";
import { loadDraft, type Draft } from "@/lib/draft";
/** undefined = loading, null = none */
export function useDraft() { const [d, setD] = useState<Draft | null | undefined>(undefined); useEffect(() => { loadDraft().then((x) => setD(x ?? null), () => setD(null)); }, []); return d; }
