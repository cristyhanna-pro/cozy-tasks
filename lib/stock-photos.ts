export const STOCK_PHOTO_BUCKET = "stock-photos";

export function newStockPhotoPath(userId: string, uuid: string): string {
  return `${userId}/${uuid}.jpg`;
}

/** True only for "<userId>/<uuid>.jpg": blocks other folders, "../" and subfolders. */
export function isOwnStockPhotoPath(path: string, userId: string): boolean {
  return path.startsWith(`${userId}/`) && /^[0-9a-f-]{36}\.jpg$/.test(path.slice(userId.length + 1));
}
