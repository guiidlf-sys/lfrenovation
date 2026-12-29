import type { MetadataRoute } from "next";
import { MODE_DEMO, URL_SITE } from "@/lib/config";
/** Tant que le site est en démonstration, il demande à ne pas apparaître dans Google. */
export default function robots(): MetadataRoute.Robots {
  return MODE_DEMO
    ? { rules: { userAgent: "*", disallow: "/" } }
    : { rules: { userAgent: "*", allow: "/", disallow: ["/pro", "/connexion", "/compte", "/espace", "/api"] }, sitemap: `${URL_SITE}/sitemap.xml` };
}
