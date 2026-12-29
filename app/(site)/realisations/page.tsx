import type { Metadata } from "next";
import { PageRealisations } from "@/components/site/pages";
export const metadata: Metadata = { title: "Réalisations et avant/après", description: "Galerie de projets de rénovation : cuisines, salles de bains, combles, façades et extérieurs, avec comparateur avant/après.", alternates: { canonical: "/realisations" } };
export default function Page() {
  return <PageRealisations />;
}
