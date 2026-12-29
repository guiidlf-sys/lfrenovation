import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/pro", name: "Rénovation LF – Espace pro", short_name: "Rénovation LF", description: "Devis, factures, chantiers et calendrier de Rénovation LF.",
    start_url: "/pro", scope: "/", display: "standalone", lang: "fr", background_color: "#0c1d38", theme_color: "#0c1d38",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Nouveau devis", url: "/pro/devis/nouveau" },
      { name: "Calendrier", url: "/pro/calendrier" },
    ],
  };
}
