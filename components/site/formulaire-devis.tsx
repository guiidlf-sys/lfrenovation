"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, Paperclip, X } from "lucide-react";
import { schemaDemande } from "@/lib/demande-schema";
import { NB_MAX_FICHIERS_DEMANDE } from "@/lib/config";
import { aujourdhui, taille } from "@/lib/format";
import { espace, magasin } from "@/lib/store";
import type { EspaceClient } from "@/lib/types";
import { ZoneDepot } from "@/components/ui/fichiers";
import { useContenu } from "./contenu";

const BUDGETS = ["Je ne sais pas encore", "Moins de 5 000 €", "5 000 à 10 000 €", "10 000 à 25 000 €", "25 000 à 50 000 €", "Plus de 50 000 €"];

function Champ({ nom, label, erreur, facultatif, children }: { nom: string; label: string; erreur?: string; facultatif?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={nom} className="mb-1.5 block font-semibold">{label}{facultatif && <span className="font-normal text-gris-600"> (facultatif)</span>}</label>
      {children}
      {erreur && <p id={`${nom}-erreur`} className="mt-1.5 font-semibold text-[#b3202f]">{erreur}</p>}
    </div>
  );
}

export function FormulaireDevis() {
  const { prestations, parametres } = useContenu();
  const choisi = useSearchParams().get("travaux");
  const defaut = prestations.find((p) => p.slug === choisi)?.titre ?? "";
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [etat, setEtat] = useState<"saisie" | "envoi" | "ok">("saisie");
  const [message, setMessage] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const [moi, setMoi] = useState<EspaceClient["client"] | null | undefined>(undefined);
  useEffect(() => { espace.charger().then((e) => setMoi(e?.client ?? null), () => setMoi(null)); }, []);

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const brut = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, unknown>;
    const r = schemaDemande.safeParse({ ...brut, date_souhaitee: brut.date_souhaitee || null });
    if (!r.success) {
      const err: Record<string, string> = {};
      for (const i of r.error.issues) err[String(i.path[0])] ??= i.message;
      setErreurs(err);
      form.current?.querySelector<HTMLElement>(`[name="${Object.keys(err)[0]}"]`)?.focus();
      return;
    }
    setErreurs({});
    setMessage("");
    setEtat("envoi");
    try {
      await magasin.envoyerDemande(r.data, fichiers);
      setEtat("ok");
    } catch (x) {
      setMessage(x instanceof Error ? x.message : "L'envoi a échoué.");
      setEtat("saisie");
    }
  }

  if (moi === undefined) return <p role="status" className="min-h-[40rem] text-gris-600">Chargement de votre compte…</p>;
  if (!moi) return <div className="self-start rounded-2xl bg-gris-50 p-8"><h2 className="text-2xl">Vous êtes connecté avec le compte de l&apos;entreprise</h2><p className="mt-2 text-lg text-gris-700">Pour essayer une demande, utilisez un compte client. Pour créer un devis, passez par l&apos;espace pro.</p><Link href="/pro" className="btn btn-nuit mt-5">Ouvrir l&apos;espace pro</Link></div>;
  if (etat === "ok")
    return (
      <div tabIndex={-1} ref={(d) => { d?.focus({ preventScroll: true }); d?.scrollIntoView({ block: "center" }); }} className="self-start rounded-2xl bg-gris-50 p-8 md:p-12" role="status">
        <span className="grid size-14 place-items-center rounded-lg bg-orange-600 text-white"><Check className="size-8" aria-hidden /></span>
        <h2 className="mt-6 text-3xl">Votre demande est bien enregistrée.</h2>
        <p className="mt-3 text-lg text-gris-700">Vous la suivez dans votre espace. Nous vous rappelons pour en parler et convenir d&apos;une visite. Pour une urgence, appelez le {parametres.telephone}.</p>
        {magasin.demo && <p className="mt-4 text-gris-700">En démonstration, la demande reste dans ce navigateur : vous la retrouverez dans <Link className="font-semibold underline" href="/pro/demandes">Espace pro, Demandes reçues</Link>.</p>}
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/espace" className="btn btn-orange">Ouvrir mon espace</Link><button type="button" className="btn btn-clair" onClick={() => { setFichiers([]); setEtat("saisie"); }}>Envoyer une autre demande</button></div>
      </div>
    );

  const c = (nom: string, plus: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input id={nom} name={nom} className="champ" aria-invalid={!!erreurs[nom]} aria-describedby={erreurs[nom] ? `${nom}-erreur` : undefined} {...plus} />
  );
  return (
    <form ref={form} onSubmit={envoyer} noValidate className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      <Champ nom="prenom" label="Prénom" erreur={erreurs.prenom}>{c("prenom", { autoComplete: "given-name", defaultValue: moi.prenom })}</Champ>
      <Champ nom="nom" label="Nom" erreur={erreurs.nom}>{c("nom", { autoComplete: "family-name", defaultValue: moi.nom })}</Champ>
      <Champ nom="telephone" label="Téléphone" erreur={erreurs.telephone}>{c("telephone", { type: "tel", autoComplete: "tel", inputMode: "tel", defaultValue: moi.telephone })}</Champ>
      <Champ nom="email" label="Adresse e-mail de votre compte" erreur={erreurs.email}>{c("email", { type: "email", readOnly: true, defaultValue: moi.email, className: "champ bg-gris-100" })}</Champ>
      <div className="sm:col-span-2"><Champ nom="adresse" label="Adresse du chantier" erreur={erreurs.adresse}>{c("adresse", { autoComplete: "street-address", defaultValue: [moi.adresse, `${moi.code_postal} ${moi.ville}`.trim()].filter(Boolean).join(", "), placeholder: "Rue, code postal et ville" })}</Champ></div>
      <div className="sm:col-span-2">
        <Champ nom="type_travaux" label="Type de travaux" erreur={erreurs.type_travaux}>
          <select key={defaut} id="type_travaux" name="type_travaux" defaultValue={defaut} className="champ" aria-invalid={!!erreurs.type_travaux}>
            <option value="">Choisir dans la liste</option>
            {prestations.map((p) => <option key={p.id}>{p.titre}</option>)}
            <option>Plusieurs types de travaux</option>
            <option>Autre</option>
          </select>
        </Champ>
      </div>
      <Champ nom="surface" label="Surface approximative" facultatif>{c("surface", { placeholder: "Par exemple 25 m²" })}</Champ>
      <Champ nom="budget" label="Budget estimé" facultatif><select id="budget" name="budget" className="champ" defaultValue={BUDGETS[0]}>{BUDGETS.map((b) => <option key={b}>{b}</option>)}</select></Champ>
      <div className="sm:col-span-2">
        <Champ nom="description" label="Votre projet" erreur={erreurs.description}>
          <textarea id="description" name="description" rows={6} className="champ" aria-invalid={!!erreurs.description} aria-describedby={erreurs.description ? "description-erreur" : undefined} placeholder="Ce que vous voulez changer, l'état actuel, les contraintes d'accès…" />
        </Champ>
      </div>
      <Champ nom="date_souhaitee" label="Date souhaitée" facultatif erreur={erreurs.date_souhaitee}>{c("date_souhaitee", { type: "date", min: aujourdhui() })}</Champ>
      <div className="sm:col-span-2">
        <p className="mb-1.5 font-semibold">Photos et documents <span className="font-normal text-gris-600">(facultatif)</span></p>
        <ZoneDepot titre="Ajouter des photos ou des plans" onFichiers={(f) => setFichiers((a) => [...a, ...f].slice(0, NB_MAX_FICHIERS_DEMANDE))} aide={`PDF, photos, Word ou Excel, ${NB_MAX_FICHIERS_DEMANDE} fichiers maximum`} />
        {fichiers.length > 0 && (
          <ul className="mt-3 divide-y divide-gris-200 rounded-lg border border-gris-200">
            {fichiers.map((f, i) => (
              <li key={i} className="flex items-center gap-3 py-1 pr-1 pl-4"><Paperclip className="size-4 shrink-0 text-gris-500" aria-hidden /><span className="min-w-0 flex-1 truncate">{f.name}</span><span className="text-[15px] text-gris-600">{taille(f.size)}</span>
                <button type="button" className="grid size-11 place-items-center rounded hover:bg-gris-100" aria-label={`Retirer ${f.name}`} onClick={() => setFichiers((a) => a.filter((_, k) => k !== i))}><X className="size-5" /></button></li>
            ))}
          </ul>
        )}
      </div>
      <div className="absolute -left-[9999px]" aria-hidden="true"><label htmlFor="site_web">Ne pas remplir</label><input id="site_web" name="site_web" tabIndex={-1} autoComplete="off" /></div>
      <div className="sm:col-span-2">
        <p className="mb-5 text-[15px] text-gris-600">Vos informations servent uniquement à répondre à votre demande. <Link href="/confidentialite" className="underline">En savoir plus</Link></p>
        {message && <p role="alert" className="mb-4 rounded-lg bg-[#fdecee] px-4 py-3 font-semibold text-[#8f1623]">{message}</p>}
        <button className="btn btn-orange w-full sm:w-auto" disabled={etat === "envoi"}>{etat === "envoi" ? "Envoi en cours…" : "Envoyer ma demande"}</button>
      </div>
    </form>
  );
}
