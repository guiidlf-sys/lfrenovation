"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { clientNavigateur } from "@/lib/supabase/client";
import { LogoComplet, Marque } from "@/components/ui/logo";

function Cadre({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-nuit-900 lg:grid-cols-2">
      <div className="hidden place-items-center p-12 lg:grid"><div className="text-center text-white"><Marque className="mx-auto h-28" /><p className="titre mt-10 text-4xl">Vos devis, vos chantiers,<br />votre journée.</p></div></div>
      <div className="grid place-items-center bg-white p-6 lg:rounded-l-3xl">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 inline-flex min-h-11 items-center gap-2 font-semibold text-gris-600 hover:text-nuit-900"><ArrowLeft className="size-5" aria-hidden />Retour au site</Link>
          <div className="mb-6 lg:hidden"><LogoComplet nom="Rénovation LF" /></div>
          <h1 className="text-4xl">{titre}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}
const Erreur = ({ t }: { t: string }) => (t ? <p role="alert" className="rounded-lg bg-[#fdecee] px-4 py-3 font-semibold text-[#8f1623]">{t}</p> : null);

export function PageNouveauMotDePasse() {
  const router = useRouter();
  const [mdp, setMdp] = useState("");
  const [erreur, setErreur] = useState("");
  return (
    <Cadre titre="Nouveau mot de passe">
      <form className="mt-6 grid gap-5" onSubmit={async (e) => { e.preventDefault(); if (mdp.length < 12) return setErreur("Choisissez au moins 12 caractères."); const r = await clientNavigateur().auth.updateUser({ password: mdp }); if (r.error) setErreur("Le lien a expiré ou le mot de passe est refusé. Recommencez depuis « Mot de passe oublié »."); else router.replace("/pro"); }}>
        <div><label htmlFor="mdp" className="mb-1.5 block font-semibold">Mot de passe (12 caractères minimum)</label><input id="mdp" type="password" required autoComplete="new-password" className="champ" value={mdp} onChange={(e) => setMdp(e.target.value)} /></div>
        <Erreur t={erreur} /><button className="btn btn-orange">Enregistrer</button>
      </form>
    </Cadre>
  );
}
