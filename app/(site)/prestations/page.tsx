import type { Metadata } from "next";
import { PagePrestations } from "@/components/site/pages";
export const metadata: Metadata = { title: "Travaux de rénovation à Chelles et en Seine-et-Marne", description: "Maçonnerie, peinture, plomberie, électricité, carrelage, isolation, façade : toutes les prestations de Rénovation LF à Chelles (77) et en Île-de-France.", alternates: { canonical: "/prestations" } };
export default function Page() {
  return <PagePrestations />;
}
