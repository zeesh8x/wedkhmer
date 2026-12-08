"use client";
/**
 * The draft is always written to IndexedDB first, so nothing is lost offline or while signed out.
 * When someone is signed in, it is then copied to their account in the background.
 */
import type { Wedding } from "@/types";
import { api, ApiError, type Saved, type User } from "./api";
import { dataUrlToBlob, isEmptyWedding, localFiles, withoutLocalFiles, withUploads } from "./sync";

export type Remote = { id: string; version: number; userId: string };
export type Draft = { wedding: Wedding; step: number; savedAt: string; uid?: string; dirty?: boolean; remote?: Remote };
export type CloudStatus = "local" | "syncing" | "synced" | "offline" | "conflict" | "error";

function db(): Promise<IDBDatabase> {
  return new Promise((ok, no) => { const r = indexedDB.open("wedkhmer", 1); r.onupgradeneeded = () => r.result.createObjectStore("drafts"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
}
/** Read and write inside one transaction, so a background sync never overwrites a newer edit. */
async function change(fn: (current: Draft | undefined) => Draft | null | undefined): Promise<Draft | undefined> {
  const d = await db();
  return new Promise((ok, no) => {
    const tx = d.transaction("drafts", "readwrite"); const store = tx.objectStore("drafts"); let result: Draft | undefined;
    const read = store.get("current");
    read.onsuccess = () => { const next = fn(read.result); if (next === null) { store.delete("current"); result = undefined; } else if (next) { store.put(next, "current"); result = next; } else result = read.result; };
    tx.oncomplete = () => { d.close(); ok(result); }; tx.onerror = tx.onabort = () => { d.close(); no(tx.error); };
  });
}
export const loadDraft = () => change(() => undefined);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export async function saveDraft(d: Pick<Draft, "wedding" | "step" | "savedAt">) {
  await change((old) => {
    const changed = !old || JSON.stringify(old.wedding) !== JSON.stringify(d.wedding);
    return { ...d, uid: old?.uid ?? newId(), remote: old?.remote, dirty: changed || old?.dirty };
  });
  schedule();
}
export async function clearDraft() { await change(() => null); uploaded.clear(); setStatus("local"); }

/* ---- background copy to the account ---- */
let status: CloudStatus = "local";
const listeners = new Set<() => void>();
export const cloudStatus = () => status;
export const onCloudStatus = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
function setStatus(s: CloudStatus) { status = s; listeners.forEach((f) => f()); }

const uploaded = new Map<string, string>(); // on-device file -> address on the server, for the open wedding
let uploadedFor = "";
let queue: Promise<CloudStatus> = Promise.resolve("local");
let timer: ReturnType<typeof setTimeout> | undefined;
function schedule() { clearTimeout(timer); timer = setTimeout(() => void syncDraft(), 900); }
export function syncDraft(): Promise<CloudStatus> { clearTimeout(timer); queue = queue.then(push).then((s) => { setStatus(s); return s; }); return queue; }

const currentUser = async () => (await api<{ user: User | null }>("/auth/session")).user;

async function push(): Promise<CloudStatus> {
  try {
    for (let round = 0; round < 5; round++) {
      let draft = await loadDraft();
      if (!draft) return "local";
      const user = await currentUser();
      if (!user) return "local";
      if (draft.remote && draft.remote.userId !== user.id) return "local";
      if (!draft.remote && isEmptyWedding(draft.wedding)) return "local";
      if (draft.remote && !draft.dirty) return "synced";
      setStatus("syncing");
      const uid = draft.uid;
      let remote = draft.remote;
      if (!remote) {
        const made = await api<Saved>("/weddings", { json: withoutLocalFiles(draft.wedding) });
        remote = { id: made.id, version: made.version, userId: user.id };
        const r = remote;
        draft = await change((c) => (c && c.uid === uid ? { ...c, remote: r, dirty: true } : undefined));
        if (draft?.uid !== uid) return "local";
      }
      if (uploadedFor !== remote.id) { uploaded.clear(); uploadedFor = remote.id; }
      const sent = draft!;
      for (const file of localFiles(sent.wedding)) {
        if (uploaded.has(file.src)) continue;
        const form = new FormData(); form.set("kind", file.kind); form.set("file", dataUrlToBlob(file.src), file.name);
        uploaded.set(file.src, (await api<{ url: string }>(`/weddings/${remote.id}/media`, { form })).url);
      }
      let saved: Saved;
      try { saved = await api<Saved>(`/weddings/${remote.id}`, { method: "PUT", json: { ...withUploads(sent.wedding, uploaded), version: remote.version } }); }
      catch (e) {
        if (e instanceof ApiError && e.status === 422 && uploaded.size && round === 0) { uploaded.clear(); continue; }
        if (e instanceof ApiError && e.status === 404) { await change((c) => (c && c.uid === uid ? { ...c, remote: undefined, dirty: false } : undefined)); return "local"; }
        throw e;
      }
      const after = await change((c) => c && c.uid === uid
        ? { ...c, wedding: withUploads(c.wedding, uploaded), remote: { ...remote!, version: saved.version }, dirty: c.savedAt !== sent.savedAt }
        : undefined);
      if (after?.uid !== uid || !after?.dirty) return "synced";
    }
    return "synced";
  } catch (e) {
    if (!(e instanceof ApiError)) return "error";
    if (e.status === 409) return "conflict";
    return e.status === 0 || e.status === 503 ? "offline" : e.status === 401 ? "local" : "error";
  }
}

/** Replace the draft on this device with a wedding saved in the account. */
export async function openSaved(saved: Saved, userId: string, step = 0) {
  uploaded.clear();
  await change(() => ({ wedding: saved.wedding, step, savedAt: new Date().toISOString(), uid: newId(), dirty: false, remote: { id: saved.id, version: saved.version, userId } }));
  setStatus("synced");
}
/** Conflict: either take the newer copy from the account, or overwrite it with this device's copy. */
export async function resolveConflict(keep: "mine" | "theirs") {
  const d = await loadDraft(); if (!d?.remote) return;
  const newest = await api<Saved>(`/weddings/${d.remote.id}`);
  if (keep === "theirs") return openSaved(newest, d.remote.userId, d.step);
  await change((c) => c && c.remote && { ...c, dirty: true, remote: { ...c.remote, version: newest.version } });
  await syncDraft();
}
/** After signing in: a draft left by a different account must not follow into this one. */
export async function adoptDraft(user: User) {
  const d = await loadDraft();
  if (d?.remote && d.remote.userId !== user.id) return clearDraft();
  await syncDraft();
}

export const emptyWedding = (): Wedding => ({ slug: "", brideName: "", groomName: "", brideNameKm: "", groomNameKm: "", brideParents: "", groomParents: "", type: "wedding", language: "both",
  events: [{ id: "e1", name: "", date: "", start: "", end: "", venue: "", address: "", mapsUrl: "", description: "" }], photos: [], qr: null, message: { en: "", km: "" }, templateSlug: "" });
