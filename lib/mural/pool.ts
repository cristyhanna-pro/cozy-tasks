import "server-only";
import type { MuralPhoto } from "./pick";
import photos from "./photos.json";

const pool = photos as MuralPhoto[];
const byId = new Map(pool.map(p => [p.id, p]));

export const getPool = (): MuralPhoto[] => pool;
export const getPhoto = (id: string): MuralPhoto | undefined => byId.get(id);
