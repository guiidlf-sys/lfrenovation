import type { Metadata } from "next";
import { PageNouveauMotDePasse } from "@/components/pro/connexion";
export const metadata: Metadata = { title: "Nouveau mot de passe", robots: { index: false } };
export default function Page() {
  return <PageNouveauMotDePasse />;
}
