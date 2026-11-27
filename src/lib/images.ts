import { getPublicEnv } from "@/lib/env";

export type ImageBucket = "restaurant-images" | "dish-images";

/** Public URL for an object in one of the public image buckets, or null. */
export function publicImageUrl(bucket: ImageBucket, path: string | null): string | null {
  const env = getPublicEnv();
  if (!env || !path) return null;
  const key = path.split("/").map(encodeURIComponent).join("/");
  return `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${key}`;
}
