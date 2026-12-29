import type { MetadataRoute } from "next";
import { URL_SITE } from "@/lib/config";
import { contenuSite } from "@/lib/contenu-serveur";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { prestations } = await contenuSite();
  return ["", "/prestations", "/realisations", "/a-propos", "/contact", ...prestations.map((p) => `/prestations/${p.slug}`)].map((u) => ({
    url: `${URL_SITE}${u}`, changeFrequency: "monthly", priority: u === "" ? 1 : u === "/contact" ? 0.9 : 0.7,
  }));
}
