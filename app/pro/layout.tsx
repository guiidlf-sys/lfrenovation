import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CadrePro } from "@/components/pro/cadre";
import { MODE_DEMO } from "@/lib/config";
import { adminConnecte, utilisateur } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Espace pro", robots: { index: false, follow: false } };

/** Deuxième contrôle côté serveur (après proxy.ts) ; le troisième est fait par la base elle-même (RLS). */
export default async function LayoutPro({ children }: { children: React.ReactNode }) {
  // Un client connecté est renvoyé vers son propre espace.
  if (!MODE_DEMO && !(await adminConnecte())) redirect((await utilisateur()) ? "/espace" : "/compte?mode=connexion");
  return <CadrePro><Suspense>{children}</Suspense></CadrePro>;
}
