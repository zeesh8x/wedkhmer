import { describe, expect, it } from "vitest";
import { emptyWedding } from "@/lib/draft";
import { guestsFromCsv } from "@/lib/csv";
import { dataUrlToBlob, isEmptyWedding, localFiles, withoutLocalFiles, withUploads } from "@/lib/sync";
import type { Wedding } from "@/types";

const photo = "data:image/webp;base64,AAAA";
const w: Wedding = { ...emptyWedding(), brideName: "A", photos: [{ id: "1", role: "couple", src: photo }, { id: "2", role: "bride", src: "/samples/hero.jpg" }],
  qr: { src: "data:image/png;base64,BBBB", recipient: "R" }, music: { kind: "upload", src: "data:audio/mpeg;base64,SUQz", name: "song.mp3" } };

describe("saving to an account", () => {
  it("does not create an account copy of an untouched draft", () => { expect(isEmptyWedding(emptyWedding())).toBe(true); expect(isEmptyWedding(w)).toBe(false); });
  it("uploads only files that live on the device", () => expect(localFiles(w).map((f) => f.kind)).toEqual(["image", "qr", "audio"]));
  it("sends no file data before the wedding exists", () => expect(JSON.stringify(withoutLocalFiles(w))).not.toContain("data:"));
  it("swaps every uploaded file for its address", () => {
    const urls = new Map(localFiles(w).map((f, i) => [f.src, `/api/v1/media/${i}`]));
    const out = withUploads(w, urls);
    expect(JSON.stringify(out)).not.toContain("data:"); expect(out.photos[1].src).toBe("/samples/hero.jpg");
  });
  it("turns a data address back into bytes", async () => { const b = dataUrlToBlob("data:audio/mpeg;base64,SUQz"); expect(b.type).toBe("audio/mpeg"); expect(await b.text()).toBe("ID3"); });
});

describe("guest list import", () => {
  it("reads quoted CSV with Khmer names, skips the header and keeps seats in range", () => {
    const list = guestsFromCsv('﻿name,household,phone,seats,language\r\n"Chan, Sample",គ្រួសារ ចាន់,012,99,en\r\n\r\nសុខ,,,,\n');
    expect(list).toEqual([{ name: "Chan, Sample", household: "គ្រួសារ ចាន់", phone: "012", maxAttendees: 50, language: "en" }, { name: "សុខ", household: "", phone: "", maxAttendees: 1, language: "km" }]);
  });
});
