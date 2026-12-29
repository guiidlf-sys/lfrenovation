import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageCompte } from "@/components/client/compte";
import { MODE_DEMO } from "@/lib/config";
import { adminConnecte, utilisateur } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };
/** Connexion commune : une personne déjà connectée va directement dans son espace, pro ou client. */
export default async function Page() {
  if (!MODE_DEMO && (await utilisateur())) redirect((await adminConnecte()) ? "/pro" : "/espace");
  return <Suspense><PageCompte /></Suspense>;
}
