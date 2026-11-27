import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { ImageBucket } from "@/lib/images";

const MAX_BYTES = 2 * 1024 * 1024;

const ascii = (b: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...b.slice(from, to));

const TYPES: Record<string, { ext: string; magic: (b: Uint8Array) => boolean }> = {
  "image/jpeg": { ext: "jpg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", magic: (b) => b[0] === 0x89 && ascii(b, 1, 4) === "PNG" },
  "image/webp": {
    ext: "webp",
    magic: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP",
  },
};

/** An error whose message is safe to show in the form. */
export class UploadError extends Error {}

/** A non-empty file from a form, or null when the field was left empty. */
export function fileFrom(formData: FormData, name: string): File | null {
  const value = formData.get(name);
  return value instanceof File && value.size > 0 ? value : null;
}

/**
 * Validates type, size and the file's real signature (not just its name),
 * then uploads under a random key. Returns the object key.
 */
export async function uploadImage(
  supabase: SupabaseClient<Database>,
  bucket: ImageBucket,
  file: File,
): Promise<string> {
  const type = TYPES[file.type];
  if (!type) throw new UploadError("Images must be JPEG, PNG or WebP.");
  if (file.size > MAX_BYTES) throw new UploadError("Images must be 2 MB or smaller.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!type.magic(bytes)) throw new UploadError("That file is not a valid image.");

  const path = `${crypto.randomUUID()}.${type.ext}`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, bytes, { contentType: file.type, upsert: false });
  if (error) throw new UploadError(`Upload failed: ${error.message}`);
  return path;
}

export async function removeImage(
  supabase: SupabaseClient<Database>,
  bucket: ImageBucket,
  path: string | null,
): Promise<void> {
  if (path) await supabase.storage.from(bucket).remove([path]);
}
