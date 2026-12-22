// Gera lib/mural/photos.json a partir de data/unsplash/*.jsonl (sem blur_hash, sem id repetido).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const src = new URL("../data/unsplash/", import.meta.url);
const out = new URL("../lib/mural/", import.meta.url);
const byId = new Map();

for (const file of readdirSync(src).filter(f => f.endsWith(".jsonl")).sort()) {
  for (const line of readFileSync(new URL(file, src), "utf8").split("\n")) {
    if (!line.trim()) continue;
    const { blur_hash, ...photo } = JSON.parse(line);
    if (!byId.has(photo.id)) byId.set(photo.id, photo);
  }
}

mkdirSync(out, { recursive: true });
writeFileSync(new URL("photos.json", out), JSON.stringify([...byId.values()]) + "\n");
console.log(`${byId.size} photos`);
