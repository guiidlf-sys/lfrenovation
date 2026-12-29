import type { Metadata } from "next";
import { Suspense } from "react";
import { PageContact } from "@/components/site/pages";
export const metadata: Metadata = { title: "Devis de rénovation à Chelles (77)", description: "Demandez un devis à Rénovation LF pour vos travaux à Chelles, en Seine-et-Marne et en Île-de-France. Joignez vos photos en ligne.", alternates: { canonical: "/contact" } };
export default function Page() {
  return <Suspense><PageContact /></Suspense>;
}
