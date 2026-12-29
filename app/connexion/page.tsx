import type { Metadata } from "next";
import { Suspense } from "react";
import { PageConnexion } from "@/components/pro/connexion";
export const metadata: Metadata = { title: "Connexion", robots: { index: false } };
export default function Page() {
  return <Suspense><PageConnexion /></Suspense>;
}
