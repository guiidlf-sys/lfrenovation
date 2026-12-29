import type { Metadata } from "next";
import { PageAPropos } from "@/components/site/pages";
export const metadata: Metadata = { title: "Entreprise familiale de rénovation à Chelles", description: "Découvrez Rénovation LF, son savoir-faire, ses engagements et les étapes d'un chantier de rénovation.", alternates: { canonical: "/a-propos" } };
export default function Page() {
  return <PageAPropos />;
}
