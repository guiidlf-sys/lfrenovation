"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, CircleCheck, Download, Pencil, Plus, RotateCcw, Trash2, TriangleAlert } from "lucide-react";
import type { ParametresFacturation, ParametresSite, Prestation, Realisation } from "@/lib/types";
import { EMAIL_PROVISOIRE, TELEPHONE_PROVISOIRE } from "@/lib/contenu-defaut";
import { nomFichierSur } from "@/lib/format";
import { TAUX_TVA } from "@/lib/libelles";
import { creerSauvegarde } from "@/lib/sauvegarde";
import { magasin } from "@/lib/store";
import { reinitialiserDemo } from "@/lib/store/demo";
import { telecharger } from "@/lib/telecharger";
import { ZoneDepot } from "@/components/ui/fichiers";
import { ICONES, IconePrestation } from "@/components/ui/icones";
import { Photo } from "@/components/ui/photo";
import { BoutonInstaller } from "./cadre";
import { usePro } from "./donnees";
import { BarreEnregistrer, Bloc, Champ, Choix, Etiquette, Fenetre, Lien, Nombre, Onglets, Saisie, Tete, Texte } from "./ui";

const ONGLETS = [["entreprise", "Entreprise"], ["site", "Textes et photos du site"], ["prestations", "Prestations"], ["realisations", "Réalisations"], ["facturation", "Devis et factures"], ["verifier", "À vérifier"], ["securite", "Mot de passe"], ["sauvegarde", "Sauvegarde"]] as const;
type Onglet = (typeof ONGLETS)[number][0];

export function PageParametres() {
  const { nonEnregistre, demander } = usePro();
  const q = useSearchParams().get("onglet") as Onglet | null;
  const [o, setO] = useState<Onglet>(q ?? "entreprise");
  useEffect(() => { if (q) setO(q); }, [q]);
  const changer = async (v: Onglet) => { if (nonEnregistre.current && !(await demander({ titre: "Quitter sans enregistrer ?", texte: "Vos dernières modifications seront perdues.", oui: "Quitter", danger: true }))) return; setO(v); };
  return (
    <>
      <Tete titre="Paramètres" />
      <Onglets valeur={o} onValeur={(v) => void changer(v)} options={ONGLETS} />
      {{ entreprise: <Entreprise />, site: <TextesSite />, prestations: <Prestations />, realisations: <Realisations />, facturation: <Facturation />, verifier: <AVerifier />, securite: <MotDePasse />, sauvegarde: <Sauvegarde /> }[o]}
    </>
  );
}

/** Formulaire relié à un groupe de paramètres, avec barre d'enregistrement. */
function useReglages<K extends "site" | "facturation">(cle: K) {
  const { parametres, enregistrerParametres } = usePro();
  type T = K extends "site" ? ParametresSite : ParametresFacturation;
  const source = parametres[cle] as T;
  const [v, setV] = useState<T>(source);
  const [occupe, setOccupe] = useState(false);
  useEffect(() => setV(source), [source]);
  const barre = <BarreEnregistrer modifie={JSON.stringify(v) !== JSON.stringify(source)} occupe={occupe} onAnnuler={() => setV(source)} onEnregistrer={async () => { setOccupe(true); await enregistrerParametres(cle, v as never); setOccupe(false); }} />;
  const champ = (k: keyof T, label: string, plus: { aide?: string; long?: number; className?: string; type?: string } = {}) => (
    <Champ label={label} aide={plus.aide} className={plus.className}>{plus.long ? <Texte rows={plus.long} valeur={String(v[k])} onValeur={(x) => setV((s) => ({ ...s, [k]: x }))} /> : <Saisie type={plus.type} valeur={String(v[k])} onValeur={(x) => setV((s) => ({ ...s, [k]: x }))} />}</Champ>
  );
  return { v, setV, barre, champ };
}

function ChampPhoto({ valeur, onValeur, label, contenir = false }: { valeur: string | null; onValeur: (v: string | null) => void; label: string; contenir?: boolean }) {
  const { essayer } = usePro();
  const [occupe, setOccupe] = useState(false);
  return (
    <div><p className="mb-1.5 font-semibold">{label}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[10rem_1fr] sm:items-center">
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-gris-200 bg-gris-100">{valeur ? <Photo src={valeur} alt={label} sizes="160px" className={contenir ? "object-contain p-2" : "object-cover"} /> : <span className="grid h-full place-items-center p-2 text-center text-[15px] text-gris-600">Aucune photo</span>}</div>
        <div><ZoneDepot multiple={false} accept=".jpg,.jpeg,.png,.webp" titre={valeur ? "Remplacer" : "Choisir une photo"} aide="JPG, PNG ou WebP" occupe={occupe} onFichiers={async ([f]) => { setOccupe(true); const j = await essayer(() => magasin.televerser("public", "site", f)); if (j) onValeur(j.path); setOccupe(false); }} />
          {valeur && <button type="button" className="mt-1 min-h-11 font-semibold underline" onClick={() => onValeur(null)}>Retirer</button>}</div>
      </div>
    </div>
  );
}

function Entreprise() {
  const { v, setV, barre, champ } = useReglages("site");
  const legal = (k: keyof ParametresSite["legal"], label: string, aide?: string) => <Champ label={label} aide={aide}><Saisie valeur={v.legal[k]} onValeur={(x) => setV((s) => ({ ...s, legal: { ...s.legal, [k]: x } }))} /></Champ>;
  return (
    <div className="space-y-6">
      <Bloc titre="Logo"><ChampPhoto contenir label="Logo affiché sur le site, les devis et les factures" valeur={v.logo} onValeur={(x) => setV((s) => ({ ...s, logo: x }))} /><p className="mt-2 text-gris-600">Sans logo personnel, c&apos;est la maison LF qui s&apos;affiche.</p></Bloc>
      <Bloc titre="Coordonnées"><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{champ("nom", "Nom de l'entreprise")}{champ("telephone", "Téléphone", { type: "tel" })}{champ("email", "E-mail", { type: "email" })}{champ("adresse", "Adresse")}{champ("code_postal", "Code postal")}{champ("ville", "Ville")}</div></Bloc>
      <Bloc titre="Horaires">
        <ul className="space-y-3">{v.horaires.map((h, i) => <li key={i} className="flex gap-2"><Saisie aria-label="Jours" valeur={h.jour} onValeur={(x) => setV((s) => ({ ...s, horaires: s.horaires.map((y, k) => (k === i ? { ...y, jour: x } : y)) }))} /><Saisie aria-label="Heures" valeur={h.heures} onValeur={(x) => setV((s) => ({ ...s, horaires: s.horaires.map((y, k) => (k === i ? { ...y, heures: x } : y)) }))} /><button type="button" className="grid size-12 shrink-0 place-items-center rounded-lg hover:bg-gris-100" aria-label="Supprimer la ligne" onClick={() => setV((s) => ({ ...s, horaires: s.horaires.filter((_, k) => k !== i) }))}><Trash2 className="size-5" /></button></li>)}</ul>
        <button type="button" className="btn btn-clair btn-petit mt-3" onClick={() => setV((s) => ({ ...s, horaires: [...s.horaires, { jour: "", heures: "" }] }))}><Plus className="size-5" aria-hidden />Ajouter une ligne</button>
      </Bloc>
      <Bloc titre="Informations légales">
        <p className="mb-4 text-gris-600">Elles figurent sur les devis, les factures et la page Mentions légales. Recopiez-les depuis l&apos;extrait d&apos;immatriculation et l&apos;attestation d&apos;assurance.</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {legal("forme_juridique", "Forme juridique", "Par exemple : entreprise individuelle (EI), SARL, SASU")}{legal("capital", "Capital social", "Sociétés uniquement")}{legal("siret", "SIRET")}{legal("immatriculation", "Immatriculation", "RNE, ou RCS avec la ville du greffe")}{legal("tva_intra", "N° de TVA intracommunautaire")}{legal("responsable", "Nom du dirigeant")}
          {legal("assureur", "Assureur décennale", "Nom et adresse de l'assureur")}{legal("assurance_police", "N° de contrat")}{legal("assurance_zone", "Zone couverte par l'assurance")}{legal("mediateur", "Médiateur de la consommation", "Nom, adresse et site internet")}{legal("hebergeur", "Hébergeur du site", "Nom, adresse et téléphone")}
        </div>
      </Bloc>
      {barre}
    </div>
  );
}

function TextesSite() {
  const { v, setV, barre, champ } = useReglages("site");
  const photos = (l: string[]) => setV((s) => ({ ...s, photos_accueil: l }));
  return (
    <div className="space-y-6">
      <Bloc titre="Page d'accueil"><div className="grid gap-4">{champ("titre_accueil", "Grand titre")}{champ("texte_accueil", "Texte sous le titre", { long: 3 })}{champ("presentation", "Présentation rapide", { long: 4 })}{champ("slogan", "Slogan du pied de page")}</div></Bloc>
      <Bloc titre="Photos du diaporama d'accueil">
        <ul className="grid grid-cols-1 gap-6 lg:grid-cols-2">{v.photos_accueil.map((p, i) => <li key={`${p}-${i}`}><ChampPhoto label={`Photo ${i + 1}`} valeur={p} onValeur={(x) => photos(x ? v.photos_accueil.map((y, k) => (k === i ? x : y)) : v.photos_accueil.filter((_, k) => k !== i))} /></li>)}</ul>
        <div className="mt-6"><ChampPhoto key={v.photos_accueil.length} label="Ajouter une photo" valeur={null} onValeur={(x) => x && photos([...v.photos_accueil, x])} /></div>
      </Bloc>
      <Bloc titre="Autres photos"><div className="grid grid-cols-1 gap-6 lg:grid-cols-2"><ChampPhoto label="Présentation (accueil)" valeur={v.photo_presentation || null} onValeur={(x) => setV((s) => ({ ...s, photo_presentation: x ?? "" }))} /><ChampPhoto label="Page L'entreprise" valeur={v.photo_a_propos || null} onValeur={(x) => setV((s) => ({ ...s, photo_a_propos: x ?? "" }))} /></div></Bloc>
      <Bloc titre="Vos engagements">
        <p className="mb-4 text-gris-600">Affichés à l&apos;accueil et sur la page L&apos;entreprise. Gardez seulement ce que vous tenez vraiment.</p>
        <ul className="space-y-4">{v.engagements.map((g, i) => {
          const m = (x: Partial<typeof g>) => setV((s) => ({ ...s, engagements: s.engagements.map((y, k) => (k === i ? { ...y, ...x } : y)) }));
          return <li key={i} className="grid grid-cols-[1fr_auto] gap-2 rounded-xl border border-gris-200 p-3"><Saisie aria-label="Titre de l'engagement" valeur={g.titre} onValeur={(titre) => m({ titre })} /><button type="button" className="grid size-12 place-items-center rounded-lg hover:bg-gris-100" aria-label={`Supprimer « ${g.titre} »`} onClick={() => setV((s) => ({ ...s, engagements: s.engagements.filter((_, k) => k !== i) }))}><Trash2 className="size-5" /></button><div className="col-span-2"><Texte aria-label="Texte de l'engagement" rows={2} valeur={g.texte} onValeur={(texte) => m({ texte })} /></div></li>;
        })}</ul>
        <button type="button" className="btn btn-clair btn-petit mt-3" onClick={() => setV((s) => ({ ...s, engagements: [...s.engagements, { titre: "", texte: "" }] }))}><Plus className="size-5" aria-hidden />Ajouter un engagement</button>
      </Bloc>
      <Bloc titre="Page L'entreprise"><div className="grid gap-4">{champ("a_propos", "Notre façon de travailler", { long: 5 })}{champ("savoir_faire", "Le savoir-faire", { long: 5 })}</div></Bloc>
      {barre}
    </div>
  );
}

function BoutonsListe({ i, n, nom, onBouger, onEditer, onSupprimer }: { i: number; n: number; nom: string; onBouger: (d: number) => void; onEditer: () => void; onSupprimer: () => void }) {
  const b = "grid size-11 shrink-0 place-items-center rounded-lg hover:bg-gris-100 disabled:opacity-30";
  return (
    <span className="ml-auto flex">
      <button className={`${b} hidden sm:grid`} disabled={!i} aria-label={`Monter ${nom}`} onClick={() => onBouger(-1)}><ArrowUp className="size-5" /></button>
      <button className={`${b} hidden sm:grid`} disabled={i === n - 1} aria-label={`Descendre ${nom}`} onClick={() => onBouger(1)}><ArrowDown className="size-5" /></button>
      <button className={b} aria-label={`Modifier ${nom}`} onClick={onEditer}><Pencil className="size-5" /></button>
      <button className={b} aria-label={`Supprimer ${nom}`} onClick={onSupprimer}><Trash2 className="size-5" /></button>
    </span>
  );
}
const Coche = ({ label, v, on }: { label: string; v: boolean; on: (v: boolean) => void }) => <label className="flex min-h-12 items-center gap-3 font-semibold"><input type="checkbox" className="size-6 shrink-0 accent-orange-600" checked={v} onChange={(e) => on(e.target.checked)} />{label}</label>;

function Prestations() {
  const { db, enregistrer, supprimer, demander, dire } = usePro();
  const [e, setE] = useState<Prestation | null>(null);
  const liste = [...db.prestations].sort((a, b) => a.ordre - b.ordre);
  const m = <K extends keyof Prestation>(k: K, v: Prestation[K]) => setE((x) => x && { ...x, [k]: v });
  const bouger = async (i: number, d: number) => { const a = liste[i], b = liste[i + d]; await enregistrer("prestations", { ...a, ordre: b.ordre }); await enregistrer("prestations", { ...b, ordre: a.ordre }); };
  return (
    <Bloc titre="Prestations affichées sur le site" actions={<button className="btn btn-orange btn-petit" onClick={() => setE({ id: crypto.randomUUID(), slug: "", titre: "", icone: "marteau", resume: "", description: "", points: [], photo: "", ordre: Math.max(0, ...liste.map((p) => p.ordre)) + 1, actif: true })}><Plus className="size-5" aria-hidden />Ajouter</button>}>
      <ul className="divide-y divide-gris-200">{liste.map((p, i) => <li key={p.id} className="flex items-center gap-3 py-2"><IconePrestation nom={p.icone} className="size-6 shrink-0 text-orange-600" /><span className="min-w-0 font-semibold">{p.titre}</span>{!p.actif && <Etiquette ton="gris">Masquée</Etiquette>}<BoutonsListe i={i} n={liste.length} nom={p.titre} onBouger={(d) => void bouger(i, d)} onEditer={() => setE(p)} onSupprimer={async () => { if (await demander({ titre: `Supprimer « ${p.titre} » ?`, texte: "Pour la cacher sans la perdre, modifiez-la et décochez « Visible sur le site ».", oui: "Supprimer", danger: true })) await supprimer("prestations", p.id, "Prestation supprimée."); }} /></li>)}</ul>
      {e && (
        <Fenetre titre={e.titre || "Nouvelle prestation"} onFermer={() => setE(null)}>
          <form className="grid gap-4" onSubmit={async (x) => {
            x.preventDefault();
            const slug = e.slug || nomFichierSur(e.titre);
            if (db.prestations.some((p) => p.slug === slug && p.id !== e.id)) return dire("Une prestation porte déjà ce nom.", true);
            if (await enregistrer("prestations", { ...e, slug, points: e.points.map((p) => p.trim()).filter(Boolean) }, "Prestation enregistrée.")) setE(null);
          }}>
            <Champ label="Nom"><Saisie required valeur={e.titre} onValeur={(v) => m("titre", v)} /></Champ>
            <fieldset><legend className="mb-1.5 font-semibold">Icône</legend><div className="flex flex-wrap gap-2">{Object.keys(ICONES).map((k) => <button key={k} type="button" aria-label={`Icône ${k}`} aria-pressed={e.icone === k} onClick={() => m("icone", k)} className="grid size-12 place-items-center rounded-lg border border-gris-300 aria-pressed:border-nuit-900 aria-pressed:bg-nuit-900 aria-pressed:text-white"><IconePrestation nom={k} className="size-6" /></button>)}</div></fieldset>
            <Champ label="Résumé" aide="Une phrase, affichée dans la liste."><Texte rows={2} valeur={e.resume} onValeur={(v) => m("resume", v)} /></Champ>
            <Champ label="Description"><Texte rows={5} valeur={e.description} onValeur={(v) => m("description", v)} /></Champ>
            <Champ label="Ce que vous réalisez" aide="Un élément par ligne."><Texte rows={5} valeur={e.points.join("\n")} onValeur={(v) => m("points", v.split("\n"))} /></Champ>
            <ChampPhoto label="Photo" valeur={e.photo || null} onValeur={(v) => m("photo", v ?? "")} />
            <Coche label="Visible sur le site" v={e.actif} on={(v) => m("actif", v)} />
            <button className="btn btn-orange">Enregistrer</button>
          </form>
        </Fenetre>
      )}
    </Bloc>
  );
}

function Realisations() {
  const { db, enregistrer, supprimer, demander, essayer } = usePro();
  const [e, setE] = useState<Realisation | null>(null);
  const [occupe, setOccupe] = useState(false);
  const liste = [...db.realisations].sort((a, b) => a.ordre - b.ordre);
  const m = <K extends keyof Realisation>(k: K, v: Realisation[K]) => setE((x) => x && { ...x, [k]: v });
  const bouger = async (i: number, d: number) => { const a = liste[i], b = liste[i + d]; await enregistrer("realisations", { ...a, ordre: b.ordre }); await enregistrer("realisations", { ...b, ordre: a.ordre }); };
  return (
    <Bloc titre="Réalisations affichées sur le site" actions={<button className="btn btn-orange btn-petit" onClick={() => setE({ id: crypto.randomUUID(), titre: "", categorie: "", ville: "", annee: String(new Date().getFullYear()), description: "", photos: [], avant: null, apres: null, illustratif: false, publie: true, ordre: Math.min(1, ...liste.map((p) => p.ordre)) - 1 })}><Plus className="size-5" aria-hidden />Ajouter</button>}>
      <ul className="divide-y divide-gris-200">{liste.map((r, i) => <li key={r.id} className="flex items-center gap-3 py-2"><span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-gris-100"><Photo src={r.photos[0]?.src ?? r.apres} alt="" sizes="56px" /></span><span className="min-w-0"><span className="block font-semibold">{r.titre}</span><span className="text-[15px] text-gris-600">{r.categorie}{r.illustratif && " (exemple)"}{!r.publie && " (masquée)"}</span></span><BoutonsListe i={i} n={liste.length} nom={r.titre} onBouger={(d) => void bouger(i, d)} onEditer={() => setE(r)} onSupprimer={async () => { if (await demander({ titre: `Supprimer « ${r.titre} » ?`, oui: "Supprimer", danger: true })) await supprimer("realisations", r.id, "Réalisation supprimée."); }} /></li>)}</ul>
      {e && (
        <Fenetre titre={e.titre || "Nouvelle réalisation"} onFermer={() => setE(null)}>
          <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={async (x) => { x.preventDefault(); if (await enregistrer("realisations", e, "Réalisation enregistrée.")) setE(null); }}>
            <Champ label="Titre" className="sm:col-span-2"><Saisie required valeur={e.titre} onValeur={(v) => m("titre", v)} /></Champ>
            <Champ label="Type de travaux" aide="Sert de filtre dans la galerie."><Saisie required list="cats" valeur={e.categorie} onValeur={(v) => m("categorie", v)} /></Champ>
            <datalist id="cats">{[...new Set([...db.realisations.map((r) => r.categorie), ...db.prestations.map((p) => p.titre)])].map((c) => <option key={c} value={c} />)}</datalist>
            <div className="grid grid-cols-2 gap-3"><Champ label="Ville"><Saisie valeur={e.ville} onValeur={(v) => m("ville", v)} /></Champ><Champ label="Année"><Saisie valeur={e.annee} onValeur={(v) => m("annee", v)} inputMode="numeric" /></Champ></div>
            <Champ label="Description" className="sm:col-span-2"><Texte rows={4} valeur={e.description} onValeur={(v) => m("description", v)} /></Champ>
            <div className="sm:col-span-2"><p className="mb-1.5 font-semibold">Galerie</p>
              <ZoneDepot accept=".jpg,.jpeg,.png,.webp" titre="Ajouter des photos" aide="JPG, PNG ou WebP" occupe={occupe} onFichiers={async (fs) => { setOccupe(true); for (const f of fs) { const j = await essayer(() => magasin.televerser("public", "realisations", f)); if (j) setE((y) => y && { ...y, photos: [...y.photos, { src: j.path, legende: "" }] }); } setOccupe(false); }} />
              <ul className="mt-3 space-y-2">{e.photos.map((p, i) => <li key={`${p.src}-${i}`} className="flex items-center gap-3"><span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-gris-100"><Photo src={p.src} alt="" sizes="56px" /></span><Saisie aria-label="Légende" placeholder="Légende" valeur={p.legende} onValeur={(v) => m("photos", e.photos.map((y, k) => (k === i ? { ...y, legende: v } : y)))} /><button type="button" className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-gris-100" aria-label="Retirer la photo" onClick={() => m("photos", e.photos.filter((_, k) => k !== i))}><Trash2 className="size-5" /></button></li>)}</ul></div>
            <p className="text-gris-600 sm:col-span-2">Avec une photo avant et une photo après prises du même endroit, le curseur de comparaison s&apos;affiche automatiquement.</p>
            <ChampPhoto label="Avant" valeur={e.avant} onValeur={(v) => m("avant", v)} /><ChampPhoto label="Après" valeur={e.apres} onValeur={(v) => m("apres", v)} />
            <Coche label="Visible sur le site" v={e.publie} on={(v) => m("publie", v)} /><Coche label="Photo d'illustration (pas un de mes chantiers)" v={e.illustratif} on={(v) => m("illustratif", v)} />
            <button className="btn btn-orange sm:col-span-2">Enregistrer</button>
          </form>
        </Fenetre>
      )}
    </Bloc>
  );
}

function Facturation() {
  const { v, setV, barre, champ } = useReglages("facturation");
  const nb = (k: "validite_devis_jours" | "echeance_jours" | "acompte_defaut", label: string, suffixe?: string) => <Champ label={label}><Nombre decimales={0} suffixe={suffixe} valeur={v[k]} onValeur={(x) => setV((s) => ({ ...s, [k]: x }))} /></Champ>;
  const prefixe = (k: "prefixe_devis" | "prefixe_facture", label: string) => <Champ label={label} aide={`Exemple : ${v[k]}-${new Date().getFullYear()}-0001`}><Saisie maxLength={8} valeur={v[k]} onValeur={(x) => setV((s) => ({ ...s, [k]: x.toUpperCase().replace(/[^A-Z0-9]/g, "") || s[k] }))} /></Champ>;
  return (
    <div className="space-y-6">
      <Bloc titre="Numérotation et délais"><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{prefixe("prefixe_devis", "Préfixe des devis")}{prefixe("prefixe_facture", "Préfixe des factures")}{nb("validite_devis_jours", "Validité d'un devis (jours)")}{nb("echeance_jours", "Délai de paiement (jours)")}{nb("acompte_defaut", "Acompte habituel", "%")}</div></Bloc>
      <Bloc titre="TVA"><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Champ label="Régime"><Choix valeur={v.regime_tva} onValeur={(x) => setV((s) => ({ ...s, regime_tva: x as typeof v.regime_tva }))} options={[["attente", "À préciser (aucune TVA affichée)"], ["normal", "TVA facturée au client"], ["franchise", "Franchise en base (pas de TVA)"]]} /></Champ>
        {v.regime_tva === "normal" && <Champ label="Taux proposé par défaut"><Choix valeur={String(v.tva_defaut)} onValeur={(x) => setV((s) => ({ ...s, tva_defaut: Number(x) }))} options={TAUX_TVA.map((t) => [String(t), `${String(t).replace(".", ",")} %`] as const)} /></Champ>}
      </div></Bloc>
      <Bloc titre="Coordonnées bancaires"><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{champ("iban", "IBAN", { aide: "Affiché uniquement sur les factures." })}{champ("bic", "BIC")}</div></Bloc>
      <Bloc titre="Textes repris automatiquement"><div className="grid gap-4">{champ("conditions_devis", "Conditions des devis", { long: 3 })}{champ("gestion_dechets", "Gestion des déchets (devis)", { long: 3 })}{champ("conditions_facture", "Conditions des factures", { long: 2 })}{champ("penalites", "Retard de paiement (factures)", { long: 3 })}{champ("mention_tva_reduite", "Mention pour la TVA à 10 % et 5,5 %", { long: 3 })}</div></Bloc>
      {barre}
    </div>
  );
}

function AVerifier() {
  const { parametres: { site, facturation: f }, db } = usePro();
  const l = site.legal;
  const points: [boolean, string, string][] = [
    [site.telephone !== TELEPHONE_PROVISOIRE && !!site.telephone, "Téléphone réel", "entreprise"], [site.email !== EMAIL_PROVISOIRE && !!site.email, "E-mail réel", "entreprise"], [!!site.adresse, "Adresse de l'entreprise", "entreprise"],
    [!!l.siret, "SIRET", "entreprise"], [!!l.forme_juridique, "Forme juridique", "entreprise"], [!!l.immatriculation, "Immatriculation", "entreprise"], [f.regime_tva !== "attente", "Régime de TVA", "facturation"], [f.regime_tva !== "normal" || !!l.tva_intra, "Numéro de TVA", "entreprise"],
    [!!l.assureur && !!l.assurance_police && !!l.assurance_zone, "Assurance décennale (assureur, contrat, zone)", "entreprise"], [!!l.mediateur, "Médiateur de la consommation", "entreprise"], [!!l.responsable && !!l.hebergeur, "Dirigeant et hébergeur (mentions légales)", "entreprise"],
    [!!f.iban, "IBAN pour les virements", "facturation"], [!db.realisations.some((r) => r.illustratif && r.publie), "Exemples remplacés par de vrais chantiers", "realisations"],
  ];
  const conseils = [
    ["Facturation électronique", "Depuis le 1er septembre 2026, une entreprise assujettie à la TVA doit pouvoir recevoir des factures électroniques par une plateforme agréée. L'obligation d'en émettre s'étend aux petites entreprises au 1er septembre 2027. Les PDF de ce logiciel ne sont pas des factures électroniques à ce format : choisissez une plateforme avec le comptable."],
    ["Logiciel et paiements de particuliers", "Un logiciel qui enregistre des paiements de clients particuliers peut relever des règles anti-fraude à la TVA (certificat, ou attestation de l'éditeur). Ce logiciel n'a ni l'un ni l'autre. Demandez au comptable si l'entreprise est concernée."],
    ["Taux de TVA", "Les taux de 10 % et 5,5 % dépendent du logement et des travaux. Faites valider les cas courants et la mention à indiquer."],
    ["Mentions des devis et factures", "Faites relire un devis et une facture générés ici : mentions obligatoires, assurance, pénalités, déchets de chantier, droit de rétractation pour un contrat signé chez le client."],
    ["Numérotation", "Si l'entreprise a déjà émis des factures cette année, choisissez un nouveau préfixe pour que les deux suites ne se mélangent pas."],
    ["Conservation", "Les factures se conservent dix ans. Téléchargez une sauvegarde chaque mois et gardez-la hors de l'ordinateur."],
  ];
  const ok = points.filter((p) => p[0]).length;
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Bloc titre={`Informations à compléter (${ok} sur ${points.length})`}>
        <ul className="divide-y divide-gris-200">{points.map(([fait, t, o]) => <li key={t} className="flex min-h-13 items-center gap-3 py-2">{fait ? <CircleCheck className="shrink-0 text-[#1d8a50]" aria-label="Fait" /> : <TriangleAlert className="shrink-0 text-orange-600" aria-label="À compléter" />}<span className="mr-auto">{t}</span>{!fait && <Lien href={`/pro/parametres?onglet=${o}`} className="font-semibold underline">Compléter</Lien>}</li>)}</ul>
      </Bloc>
      <Bloc titre="À valider avec le comptable avant usage réel"><dl className="space-y-4">{conseils.map(([t, x]) => <div key={t}><dt className="font-bold">{t}</dt><dd className="text-gris-700">{x}</dd></div>)}</dl></Bloc>
    </div>
  );
}

function MotDePasse() {
  const { essayer, dire, session } = usePro();
  const [a, setA] = useState("");
  const [n, setN] = useState("");
  const [n2, setN2] = useState("");
  return (
    <Bloc titre="Changer le mot de passe" className="max-w-xl">
      <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); if (n.length < 12) return dire("Choisissez au moins 12 caractères.", true); if (n !== n2) return dire("Les deux nouveaux mots de passe sont différents.", true); if (await essayer(async () => { await magasin.changerMotDePasse(a, n); return true; }, "Mot de passe changé.")) { setA(""); setN(""); setN2(""); } }}>
        <input type="text" autoComplete="username" value={session.email} readOnly hidden />
        <Champ label="Mot de passe actuel"><Saisie type="password" required autoComplete="current-password" valeur={a} onValeur={setA} /></Champ>
        <Champ label="Nouveau mot de passe" aide="12 caractères minimum. Une phrase facile à retenir convient très bien."><Saisie type="password" required autoComplete="new-password" valeur={n} onValeur={setN} /></Champ>
        <Champ label="Encore une fois"><Saisie type="password" required autoComplete="new-password" valeur={n2} onValeur={setN2} /></Champ>
        <button className="btn btn-orange">Changer le mot de passe</button>
      </form>
    </Bloc>
  );
}

function Sauvegarde() {
  const { db, parametres, essayer, demander, dire, relire } = usePro();
  const [etat, setEtat] = useState("");
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Bloc titre="Tout télécharger">
        <p className="mb-4 text-gris-700">Un fichier ZIP avec vos clients, devis, factures et paiements (lisibles dans Excel), et tous les documents et photos déposés.</p>
        <button className="btn btn-orange" disabled={!!etat} onClick={async () => { setEtat("Préparation…"); const r = await essayer(() => creerSauvegarde(db, parametres, (i, t) => setEtat(`Fichier ${i + 1} sur ${t}`))); setEtat(""); if (r) { await telecharger(r.blob, r.nom); if (r.manquants) dire(`${r.manquants} fichier(s) n'ont pas pu être ajoutés. La liste est dans le ZIP.`, true); } }}><Download className="size-5" aria-hidden />{etat || "Télécharger la sauvegarde"}</button>
      </Bloc>
      <Bloc titre="Application"><p className="mb-4 text-gris-700">Ajoutez l&apos;espace pro à l&apos;écran d&apos;accueil du téléphone : il s&apos;ouvrira comme une application.</p><BoutonInstaller className="btn btn-clair" /></Bloc>
      {magasin.demo && <Bloc titre="Démonstration"><p className="mb-4 text-gris-700">Efface vos essais et remet les données fictives d&apos;origine.</p><button className="btn btn-clair" onClick={async () => { if (await demander({ titre: "Remettre la démonstration à zéro ?", oui: "Remettre à zéro", danger: true })) { await reinitialiserDemo(); await relire("clients", "demandes", "devis", "factures", "paiements", "chantiers", "evenements", "documents", "prestations", "realisations", "parametres"); dire("Démonstration remise à zéro."); } }}><RotateCcw className="size-5" aria-hidden />Remettre à zéro</button></Bloc>}
    </div>
  );
}
