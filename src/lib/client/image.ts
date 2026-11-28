/**
 * Prepares a prescription photo for upload: decodes it (including iPhone HEIC
 * in Safari), shrinks it to at most 1600 px, and re-encodes it as JPEG. Drawing
 * onto a canvas also strips the photo's metadata, such as GPS location.
 */

const MAX_SIDE = 1600;
const MAX_INPUT_BYTES = 30 * 1024 * 1024;

async function decode(file: Blob): Promise<CanvasImageSource & { width: number; height: number }> {
  try {
    return await createImageBitmap(file);
  } catch {
    // Fallback for browsers whose createImageBitmap cannot read this format.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export async function prepareImage(file: Blob): Promise<Blob> {
  if (file.size > MAX_INPUT_BYTES) throw new Error("Photo too large");
  const source = await decode(file);
  let width = source.width;
  let height = source.height;
  let current: CanvasImageSource = source;

  // Halve in steps: one big jump looks worse and can fail on iPhone with very
  // large camera photos (canvas memory limits).
  while (Math.max(width, height) > MAX_SIDE * 2) {
    width = Math.round(width / 2);
    height = Math.round(height / 2);
    const step = document.createElement("canvas");
    step.width = width;
    step.height = height;
    step.getContext("2d")?.drawImage(current, 0, 0, width, height);
    current = step;
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not available");
  ctx.fillStyle = "#ffffff"; // transparent PNGs become white, not black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(current, 0, 0, canvas.width, canvas.height);
  if ("close" in source && typeof source.close === "function") source.close();

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not encode photo"))), "image/jpeg", 0.85),
  );
}
