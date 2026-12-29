import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
const hote = supabase ? new URL(supabase) : null;
const connexions = hote ? `${hote.origin} ${hote.origin.replace(/^http/, "ws")}` : "";
const dev = process.env.NODE_ENV === "development";

const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const netlify = !!process.env.NETLIFY;

const securite = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: blob: ${hote?.origin ?? ""}`,
      "font-src 'self' data:",
      `connect-src 'self' blob: data: ${connexions}`,
      `frame-src 'self' blob: ${hote?.origin ?? ""}`,
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: {
    ADRESSE_HEBERGEUR: (netlify && process.env.URL) || (vercel ? `https://${vercel}` : ""),
    SUR_NETLIFY: netlify ? "1" : "",
  },
  // Le site public est régénéré à la demande (voir app/api/revalider) : pas besoin des Cache Components.
  cacheComponents: false,
  images: {
    remotePatterns: hote ? [new URL("/storage/v1/object/public/**", hote)] : [],
    // Utile uniquement avec un Supabase installé sur le même ordinateur.
    dangerouslyAllowLocalIP: hote?.hostname === "localhost" || hote?.hostname === "127.0.0.1",
  },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async headers() {
    return [{ source: "/:path*", headers: securite }];
  },
};

export default nextConfig;
