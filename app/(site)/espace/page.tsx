import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageEspace } from "@/components/client/espace";
import { MODE_DEMO } from "@/lib/config";
import { adminConnecte } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Mon espace", robots: { index: false, follow: false } };
export default async function Page() {
  if (!MODE_DEMO && (await adminConnecte())) redirect("/pro");
  return <Suspense><PageEspace /></Suspense>;
}
