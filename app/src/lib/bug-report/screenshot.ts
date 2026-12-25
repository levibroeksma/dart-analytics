import type { ReportScreenshot } from "@lib/types";

const MAX_EDGE = 1600;
const MAX_BYTES = 1024 * 1024;
const QUALITIES = [0.85, 0.7, 0.5, 0.3];

/** `width` × `height` scaled down so the long side is at most `MAX_EDGE`; never scaled up. */
export function fittedSize(
  width: number,
  height: number,
): { width: number; height: number } {
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

/** The first JPEG, from best quality down, that fits the size limit; null when none does. */
export async function smallestFit(
  encode: (quality: number) => Promise<Blob | null>,
): Promise<Blob | null> {
  for (const quality of QUALITIES) {
    const blob = await encode(quality);
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  return null;
}

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let at = 0; at < bytes.length; at += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return btoa(binary);
}

/**
 * A picked image as a JPEG small enough to email. Redrawing it also drops its
 * metadata, such as the location a phone stores in a photo. Throws when the
 * file is not an image the browser can read.
 */
export async function prepareScreenshot(file: File): Promise<ReportScreenshot> {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  Object.assign(canvas, fittedSize(image.width, image.height));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await smallestFit(
    (quality) =>
      new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality)),
  );
  if (!blob) throw new Error("image too large");
  return {
    name: file.name,
    base64: await toBase64(blob),
    size: `${Math.max(1, Math.round(blob.size / 1024))} KB`,
  };
}
