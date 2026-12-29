import type { Metadata } from "next";
import { PageRealisations } from "@/components/site/pages";
export const metadata: Metadata = { title: "Réalisations et avant/après", description: "Galerie de projets de rénovation : salles de bains, escaliers, carrelage et aménagement intérieur, avec comparateur avant/après.", alternates: { canonical: "/realisations" } };
export default function Page() {
  return <PageRealisations />;
}
