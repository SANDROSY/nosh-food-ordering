import type { NextConfig } from "next";

// Allow images from the configured Supabase project (covers custom domains
// and local Supabase) in addition to any *.supabase.co project.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const own = supabaseUrl ? new URL(supabaseUrl) : null;

const nextConfig: NextConfig = {
  images: {
    // Only public objects from Supabase Storage.
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      ...(own && !own.hostname.endsWith(".supabase.co")
        ? [
            {
              protocol: own.protocol.replace(":", "") as "http" | "https",
              hostname: own.hostname,
              port: own.port,
              pathname: "/storage/v1/object/public/**",
            },
          ]
        : []),
    ],
  },
  experimental: {
    // Admin photo uploads (2 MB limit) plus multipart overhead.
    serverActions: { bodySizeLimit: "3mb" },
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
