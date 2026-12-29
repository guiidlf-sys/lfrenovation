import type { Metadata } from "next";
import { Suspense } from "react";
import { PageCompte } from "@/components/client/compte";
export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };
export default function Page() {
  return <Suspense><PageCompte /></Suspense>;
}
