import { redirect } from "next/navigation";

/** Ancienne adresse de l'espace pro : tout le monde se connecte désormais au même endroit. */
export default async function Page({ searchParams }: { searchParams: Promise<{ lien?: string }> }) {
  redirect((await searchParams).lien === "expire" ? "/compte?lien=expire" : "/compte?mode=connexion");
}
