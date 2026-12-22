import type { MuralPhoto } from "./pick";

/** FNV-1a 32-bit, unsigned, of `${taskId}:${photoId}`. */
export function photoHash(taskId: string, photoId: string): number {
  const text = `${taskId}:${photoId}`;
  let hash = 0x811c9dc5;
  // Ids are ASCII, so char codes are the bytes.
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

/** Fixed photo per task, so the blurred preview and the reveal show the same one. */
export function assignPhotos(pool: MuralPhoto[], ownedIds: Set<string>, taskIds: string[]): Map<string, MuralPhoto> {
  const taken = new Set(ownedIds);
  const assigned = new Map<string, MuralPhoto>();
  for (const taskId of [...taskIds].sort()) {
    let best: MuralPhoto | undefined;
    let bestHash = Infinity;
    for (const photo of pool) {
      if (taken.has(photo.id)) continue;
      const hash = photoHash(taskId, photo.id);
      if (hash < bestHash || (hash === bestHash && best && photo.id < best.id)) {
        best = photo;
        bestHash = hash;
      }
    }
    if (!best) break;
    taken.add(best.id);
    assigned.set(taskId, best);
  }
  return assigned;
}
