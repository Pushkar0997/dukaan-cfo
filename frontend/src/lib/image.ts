const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const COMPRESS_ABOVE_BYTES = 2.5 * 1024 * 1024;
const MAX_EDGE_PX = 2200;

export interface PreparedImage {
  file: File;
  originalBytes: number;
  compressed: boolean;
}

export class ImagePrepError extends Error {}

async function reencodeAsJpeg(source: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(source);
  } catch {
    throw new ImagePrepError(
      "This photo format can't be read here. Use a JPEG, PNG or WEBP photo."
    );
  }
  const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new ImagePrepError("Your browser could not process this photo.");
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.86)
  );
  if (!blob) {
    throw new ImagePrepError("Your browser could not compress this photo.");
  }
  const baseName = source.name.replace(/\.[^.]+$/, "") || "parchi";
  return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
}

/**
 * Makes phone photos upload-ready: converts unsupported formats (e.g. HEIC where the
 * browser can decode it) and shrinks large photos so they upload fast on mobile data.
 */
export async function prepareBillImage(source: File): Promise<PreparedImage> {
  const needsReencode =
    !ALLOWED_TYPES.has(source.type) || source.size > COMPRESS_ABOVE_BYTES;
  if (!needsReencode) {
    return { file: source, originalBytes: source.size, compressed: false };
  }
  const file = await reencodeAsJpeg(source);
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ImagePrepError("Photo is still over 10 MB after compression. Try a closer crop.");
  }
  return { file, originalBytes: source.size, compressed: true };
}
