import type { Metadata } from "next";
import { PageMentions } from "@/components/site/pages";
export const metadata: Metadata = { title: "Mentions légales", description: "Mentions légales du site Rénovation LF.", alternates: { canonical: "/mentions-legales" } };
export default function Page() {
  return <PageMentions />;
}
