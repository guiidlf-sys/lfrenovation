"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { DEMO_EMAIL, DEMO_MOT_DE_PASSE, MODE_DEMO } from "@/lib/config";
import { magasin } from "@/lib/store";
import { clientNavigateur } from "@/lib/supabase/client";
import { LogoTexte, Marque } from "@/components/ui/logo";

function Cadre({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-nuit-900 lg:grid-cols-2">
      <div className="hidden place-items-center p-12 lg:grid"><div className="text-center text-white"><Marque clair className="mx-auto h-44" /><p className="titre mt-10 text-4xl">Vos devis, vos chantiers,<br />votre journée.</p></div></div>
      <div className="grid place-items-center bg-white p-6 lg:rounded-l-3xl">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 inline-flex min-h-11 items-center gap-2 font-semibold text-gris-600 hover:text-nuit-900"><ArrowLeft className="size-5" aria-hidden />Retour au site</Link>
          <div className="mb-6 flex items-center gap-3 lg:hidden"><Marque className="h-10" /><LogoTexte nom="Rénovation LF" /></div>
          <h1 className="text-4xl">{titre}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}
const Erreur = ({ t }: { t: string }) => (t ? <p role="alert" className="rounded-lg bg-[#fdecee] px-4 py-3 font-semibold text-[#8f1623]">{t}</p> : null);

export function PageConnexion() {
  const router = useRouter();
  const lien = useSearchParams().get("lien");
  const [email, setEmail] = useState(MODE_DEMO ? DEMO_EMAIL : "");
  const [mdp, setMdp] = useState(MODE_DEMO ? DEMO_MOT_DE_PASSE : "");
  const [erreur, setErreur] = useState(lien === "expire" ? "Ce lien a expiré. Demandez-en un nouveau." : "");
  const [info, setInfo] = useState("");
  const [occupe, setOccupe] = useState(false);
  useEffect(() => { magasin.session().then((s) => s && router.replace("/pro"), () => undefined); }, [router]);
  return (
    <Cadre titre="Espace pro">
      {MODE_DEMO && <p className="mt-4 rounded-lg bg-orange-100 px-4 py-3"><strong>Démonstration :</strong> les identifiants sont déjà remplis. Touchez « Se connecter ». Mot de passe : {DEMO_MOT_DE_PASSE}</p>}
      <form className="mt-6 grid gap-5" onSubmit={async (e) => {
        e.preventDefault(); setErreur(""); setInfo(""); setOccupe(true);
        try { await magasin.connexion(email, mdp); router.replace("/pro"); router.refresh(); } catch (x) { setErreur(x instanceof Error ? x.message : "Connexion impossible."); setOccupe(false); }
      }}>
        <div><label htmlFor="email" className="mb-1.5 block font-semibold">Adresse e-mail</label><input id="email" type="email" required autoComplete="username" className="champ" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label htmlFor="mdp" className="mb-1.5 block font-semibold">Mot de passe</label><input id="mdp" type="password" required autoComplete="current-password" className="champ" value={mdp} onChange={(e) => setMdp(e.target.value)} /></div>
        <Erreur t={erreur} />{info && <p role="status" className="rounded-lg bg-gris-100 px-4 py-3">{info}</p>}
        <button className="btn btn-orange" disabled={occupe}>{occupe ? "Connexion…" : "Se connecter"}</button>
        {!MODE_DEMO && <button type="button" className="min-h-11 font-semibold underline" onClick={async () => {
          setErreur(""); if (!email.includes("@")) return setErreur("Écrivez d'abord votre adresse e-mail.");
          await clientNavigateur().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/auth/callback` });
          setInfo("Si cette adresse a un compte, un e-mail avec un lien vient de partir. Pensez à regarder dans les indésirables.");
        }}>Mot de passe oublié</button>}
      </form>
    </Cadre>
  );
}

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
