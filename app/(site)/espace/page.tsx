import type { Metadata } from "next";
import { Suspense } from "react";
import { PageEspace } from "@/components/client/espace";
export const metadata: Metadata = { title: "Mon espace", robots: { index: false, follow: false } };
export default function Page() {
  return <Suspense><PageEspace /></Suspense>;
}
