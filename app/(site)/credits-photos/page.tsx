import type { Metadata } from "next";
import { PageCredits } from "@/components/site/pages";
export const metadata: Metadata = { title: "Crédits photos", description: "Auteurs et licences des photos d'illustration.", alternates: { canonical: "/credits-photos" } };
export default function Page() {
  return <PageCredits />;
}
