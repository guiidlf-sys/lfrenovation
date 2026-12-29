import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMessages } from "@/components/pro/messages";
export const metadata: Metadata = { title: "Messages" };
export default function Page() {
  return <Suspense><PageMessages /></Suspense>;
}
