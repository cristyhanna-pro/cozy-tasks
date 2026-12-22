/** Shrinks a photo on the device so the upload is light: longest side `maxSide`, JPEG. Rejects when the browser cannot decode the file. */
export async function resizeImage(file: File, maxSide = 1080, quality = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(file); // honors EXIF orientation in current browsers
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Canvas indisponível");
  }
  ctx.fillStyle = "#FFFFFF"; // JPEG has no alpha: transparent areas would turn black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Falha ao gerar JPEG"))), "image/jpeg", quality)
  );
}
