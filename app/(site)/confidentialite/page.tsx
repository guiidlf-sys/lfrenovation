import type { Metadata } from "next";
import { PageConfidentialite } from "@/components/site/pages";
export const metadata: Metadata = { title: "Confidentialité", description: "Traitement des données personnelles par Rénovation LF.", alternates: { canonical: "/confidentialite" } };
export default function Page() {
  return <PageConfidentialite />;
}
