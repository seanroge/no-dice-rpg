/**
 * Prepares an image file for a post. Until the backend has file storage,
 * images are embedded in the post itself, so large photos are scaled down
 * (longest side 1600px) and re-encoded to keep posts a sensible size.
 * Animated GIFs are kept as they are, since re-encoding would freeze them.
 */
const MAX_SIDE = 1600;
const MAX_GIF_BYTES = 2 * 1024 * 1024;

const readAsDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });

export async function prepareImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} isn't an image.`);
  if (file.type === "image/gif") {
    if (file.size > MAX_GIF_BYTES) throw new Error(`${file.name} is over 2 MB. Animated GIFs can't be shrunk without freezing them.`);
    return readAsDataUrl(file);
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = canvas.toDataURL("image/webp", 0.85);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.85);
}
