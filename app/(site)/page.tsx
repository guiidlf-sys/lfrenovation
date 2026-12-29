import type { Metadata } from "next";
import { PageAccueil } from "@/components/site/accueil";
export const metadata: Metadata = { alternates: { canonical: "/" } };
export default function Page() {
  return <PageAccueil />;
}
