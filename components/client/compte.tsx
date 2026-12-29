"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarDays, FileText, Mail, MessageCircle } from "lucide-react";
import { DEMO_CLIENT_EMAIL, DEMO_EMAIL, DEMO_MOT_DE_PASSE, MODE_DEMO } from "@/lib/config";
import { espace } from "@/lib/store";
import { clientNavigateur } from "@/lib/supabase/client";

/** Adresse du client connecté ; undefined tant qu'on ne sait pas encore. */
export function useSession() {
  const chemin = usePathname();
  const [s, setS] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let actif = true;
    espace.session().then((x) => actif && setS(x), () => actif && setS(null));
    return () => { actif = false; };
  }, [chemin]);
  return s;
}

/** On ne renvoie que vers des pages connues du site. */
const suiteSure = (s: string | null) => (s && /^\/(contact|espace)(\?|$)/.test(s) ? s : null);
const Message = ({ t, info }: { t: string; info?: boolean }) => (t ? <p role={info ? "status" : "alert"} className={`rounded-lg px-4 py-3 ${info ? "bg-gris-100" : "bg-[#fdecee] font-semibold text-[#8f1623]"}`}>{t}</p> : null);

export function FormulaireCompte({ suite: demandee, mode: initial = "creer" }: { suite?: string | null; mode?: "creer" | "connexion" }) {
  const router = useRouter();
  const suite = suiteSure(demandee ?? null);
  const [mode, setMode] = useState(initial);
  const [v, setV] = useState({ prenom: "", nom: "", telephone: "", email: "", motDePasse: "" });
  const [erreur, setErreur] = useState("");
  const [info, setInfo] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [attente, setAttente] = useState(false);

  const agir = async (f: () => Promise<void>) => {
    setErreur(""); setInfo(""); setOccupe(true);
    try { await f(); } catch (e) { setErreur(e instanceof Error ? e.message : "L'opération a échoué."); setOccupe(false); }
  };
  const entrer = async (email: string, mdp: string) => {
    const role = await espace.connecter(email, mdp);
    router.push(role === "pro" ? "/pro" : (suite ?? "/espace"));
    router.refresh();
  };
  const valider = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "connexion") return void agir(() => entrer(v.email, v.motDePasse));
    if (!v.prenom.trim() || !v.nom.trim()) return setErreur("Indiquez votre prénom et votre nom.");
    if (!/^[\d\s+().-]{10,20}$/.test(v.telephone.trim())) return setErreur("Indiquez un numéro de téléphone valide.");
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) return setErreur("Indiquez une adresse e-mail valide.");
    if (v.motDePasse.length < 8) return setErreur("Choisissez un mot de passe d'au moins 8 caractères.");
    void agir(async () => {
      if ((await espace.inscrire({ ...v, prenom: v.prenom.trim(), nom: v.nom.trim(), telephone: v.telephone.trim() })) === "email") return setAttente(true);
      // Première visite : l'espace s'ouvre sur la vidéo, qui mène ensuite à la demande.
      router.push(`/espace${suite ? `?suite=${encodeURIComponent(suite)}` : ""}`);
      router.refresh();
    });
  };
  const champ = (nom: keyof typeof v, label: string, plus: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div><label htmlFor={`compte-${nom}`} className="mb-1.5 block font-semibold">{label}</label>
      <input id={`compte-${nom}`} required className="champ" value={v[nom]} onChange={(e) => setV({ ...v, [nom]: e.target.value })} {...plus} /></div>
  );
  if (attente)
    return (
      <div role="status" tabIndex={-1} ref={(d) => d?.focus()} className="rounded-2xl bg-gris-50 p-8">
        <Mail className="size-10 text-orange-600" aria-hidden />
        <h2 className="mt-4 text-3xl">Plus qu&apos;une étape</h2>
        <p className="mt-3 text-lg text-gris-700">Un e-mail vient de partir vers <strong className="break-all text-nuit-900">{v.email}</strong>. Ouvrez-le et touchez le lien pour activer votre compte. Pensez à regarder dans les indésirables.</p>
        <button type="button" className="btn btn-clair mt-6" onClick={() => { setAttente(false); setOccupe(false); setMode("connexion"); }}>C&apos;est fait, me connecter</button>
      </div>
    );
  return (
    <div>
      <div className="mb-6 flex rounded-lg bg-gris-100 p-1" role="group" aria-label="Compte">
        {([["creer", "Créer mon compte"], ["connexion", "J'ai déjà un compte"]] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => { setMode(k); setErreur(""); setInfo(""); }} className="min-h-12 flex-1 rounded-md px-2 font-semibold text-gris-700 aria-pressed:bg-white aria-pressed:text-nuit-900 aria-pressed:shadow-doux">{t}</button>)}
      </div>
      <form onSubmit={valider} noValidate className="grid grid-cols-1 gap-5">
        {mode === "creer" && <><div className="grid grid-cols-1 gap-5 sm:grid-cols-2">{champ("prenom", "Prénom", { autoComplete: "given-name" })}{champ("nom", "Nom", { autoComplete: "family-name" })}</div>{champ("telephone", "Téléphone", { type: "tel", inputMode: "tel", autoComplete: "tel" })}</>}
        {champ("email", "Adresse e-mail", { type: "email", autoComplete: mode === "creer" ? "email" : "username" })}
        {champ("motDePasse", mode === "creer" ? "Mot de passe (8 caractères minimum)" : "Mot de passe", { type: "password", autoComplete: mode === "creer" ? "new-password" : "current-password" })}
        <Message t={erreur} /><Message t={info} info />
        <button className="btn btn-orange" disabled={occupe}>{occupe ? "Un instant…" : mode === "creer" ? "Créer mon compte" : "Me connecter"}</button>
        {mode === "connexion" && !MODE_DEMO && <button type="button" className="min-h-11 font-semibold underline" onClick={async () => {
          setErreur(""); if (!v.email.includes("@")) return setErreur("Écrivez d'abord votre adresse e-mail.");
          await clientNavigateur().auth.resetPasswordForEmail(v.email.trim(), { redirectTo: `${location.origin}/auth/callback` });
          setInfo("Si cette adresse a un compte, un e-mail avec un lien vient de partir. Pensez à regarder dans les indésirables.");
        }}>Mot de passe oublié</button>}
        {mode === "creer" && <p className="text-[15px] text-gris-600">Vos informations servent uniquement à suivre votre projet. <Link href="/confidentialite" className="underline">En savoir plus</Link></p>}
      </form>
      {MODE_DEMO && (
        <div className="mt-6 rounded-lg bg-orange-100 px-4 py-4">
          <p><strong>Démonstration :</strong> le compte reste dans ce navigateur et aucun e-mail ne part. N&apos;utilisez pas un vrai mot de passe.</p>
          <button type="button" className="btn btn-clair btn-petit mt-3" onClick={() => void agir(() => entrer(DEMO_CLIENT_EMAIL, DEMO_MOT_DE_PASSE))}>Ouvrir un espace client déjà rempli</button>{" "}
          <button type="button" className="btn btn-clair btn-petit mt-3" onClick={() => void agir(() => entrer(DEMO_EMAIL, DEMO_MOT_DE_PASSE))}>Ouvrir l&apos;espace admin</button>
        </div>
      )}
    </div>
  );
}

export const ATOUTS = [
  [FileText, "Vos devis et factures", "Consultez-les et téléchargez-les quand vous voulez."],
  [MessageCircle, "Une messagerie directe", "Posez vos questions et envoyez des photos."],
  [CalendarDays, "Vos rendez-vous", "Proposez un créneau et suivez les dates du chantier."],
] as const;

export function PageCompte() {
  const router = useRouter();
  const q = useSearchParams();
  const session = useSession();
  useEffect(() => { if (session) router.replace("/espace"); }, [session, router]);
  return (
    <div className="cadre grid grid-cols-1 gap-12 py-12 md:py-20 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
      <div>
        <h1 className="text-4xl md:text-5xl">Votre projet, suivi au même endroit</h1>
        <ul className="mt-8 grid gap-6">{ATOUTS.map(([I, t, d]) => <li key={t} className="flex gap-4"><I className="mt-1 size-7 shrink-0 text-orange-600" aria-hidden /><div><h2 className="text-xl">{t}</h2><p className="text-lg text-gris-700">{d}</p></div></li>)}</ul>
      </div>
      <div className="w-full max-w-xl max-lg:order-first">
        {q.get("lien") === "confirme" && <p role="status" className="mb-6 rounded-lg bg-gris-100 px-4 py-3">Si vous venez de toucher le lien reçu par e-mail, votre adresse est confirmée. Il ne reste qu&apos;à vous connecter.</p>}
        {q.get("lien") === "expire" && <p role="alert" className="mb-6 rounded-lg bg-[#fdecee] px-4 py-3 font-semibold text-[#8f1623]">Ce lien a expiré. Demandez-en un nouveau avec « Mot de passe oublié ».</p>}
        <FormulaireCompte key={q.get("mode") ?? q.get("lien") ?? ""} suite={q.get("suite")} mode={q.get("lien") || q.get("mode") === "connexion" ? "connexion" : "creer"} />
      </div>
    </div>
  );
}
