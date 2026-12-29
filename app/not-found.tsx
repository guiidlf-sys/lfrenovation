import Link from "next/link";
import { Marque } from "@/components/ui/logo";
export default function Introuvable() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-5 bg-nuit-900 p-6 text-center text-white">
      <Marque clair className="h-20" />
      <h1 className="text-4xl">Cette page n&apos;existe pas</h1>
      <p className="text-nuit-300">Le lien est peut-être ancien ou mal recopié.</p>
      <Link href="/" className="btn btn-orange">Retour à l&apos;accueil</Link>
    </main>
  );
}
