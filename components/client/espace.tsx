"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, ClipboardList, Download, FileText, House, LogOut, MessageCircle, Play, type LucideIcon } from "lucide-react";
import type { Devis, EspaceClient, Facture, RdvClient, StatutDemande, StatutDevis } from "@/lib/types";
import { etatFacture, resteAPayer, statutDevis } from "@/lib/calculs";
import { ajouterJours, aujourdhui, dateFr, dateLongue, euros, heureFr, nomClient, versISO, interlocuteur } from "@/lib/format";
import { ETATS_FACTURE, TYPES_FACTURE, type Ton } from "@/lib/libelles";
import { creerPdf, nomPdf } from "@/lib/pdf";
import { espace, magasin } from "@/lib/store";
import { telecharger } from "@/lib/telecharger";
import { Discussion } from "@/components/ui/discussion";
import { Etiquette, Fenetre } from "@/components/ui/fenetre";
import { Marque } from "@/components/ui/logo";
import { useContenu } from "@/components/site/contenu";
import { VisiteGuidee } from "./visite";

const ONGLETS: [string, string, string, LucideIcon][] = [
  ["accueil", "Accueil", "Accueil", House],
  ["messages", "Messages", "Messages", MessageCircle],
  ["rendez-vous", "Rendez-vous", "Rendez-vous", CalendarDays],
  ["documents", "Devis et factures", "Devis", FileText],
  ["demandes", "Mes demandes", "Demandes", ClipboardList],
];
/** Le même statut, dit du point de vue du client. */
const DEVIS: Record<StatutDevis, [string, Ton]> = { brouillon: ["", "gris"], envoye: ["À étudier", "bleu"], en_attente: ["À étudier", "bleu"], accepte: ["Accepté", "vert"], refuse: ["Refusé", "gris"], expire: ["Date dépassée", "ambre"] };
const DEMANDES: Record<StatutDemande, [string, Ton]> = { nouvelle: ["Envoyée", "bleu"], en_cours: ["En cours d'étude", "ambre"], traitee: ["Traitée", "vert"], archivee: ["Classée", "gris"] };
const RDV: Record<RdvClient["type"], string> = { rdv_client: "Rendez-vous", visite: "Visite de chantier", travaux: "Travaux", echeance_devis: "", echeance_facture: "", rappel: "" };
const CRENEAUX = [["08:00", "10:00"], ["10:00", "12:00"], ["14:00", "16:00"], ["16:00", "18:00"]] as const;
const heure = (h: string) => `${Number(h.slice(0, 2))} h`;
const quand = (r: RdvClient) => (r.journee ? (r.fin.slice(0, 10) === r.debut.slice(0, 10) ? dateLongue(r.debut) : `du ${dateLongue(r.debut)} au ${dateLongue(r.fin)}`) : `${dateLongue(r.debut)}, ${heureFr(r.debut)} à ${heureFr(r.fin)}`);
const Bloc = ({ titre, children, action }: { titre: string; children: React.ReactNode; action?: React.ReactNode }) => <section className="carte p-5 md:p-6"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl md:text-2xl">{titre}</h2>{action}</div>{children}</section>;

function LigneRdv({ r, onAnnuler }: { r: RdvClient; onAnnuler?: () => void }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
      <span className="grid size-14 shrink-0 place-content-center rounded-lg bg-nuit-900 text-center leading-tight text-white" aria-hidden><span className="titre text-xl">{Number(r.debut.slice(8, 10))}</span><span className="text-[13px]">{new Date(`${r.debut.slice(0, 10)}T12:00`).toLocaleDateString("fr-FR", { month: "short" })}</span></span>
      <div className="min-w-0 flex-1 basis-48"><p className="font-semibold">{RDV[r.type]}{r.motif && ` : ${r.motif}`}</p><p className="text-gris-700 first-letter:uppercase">{quand(r)}</p>{r.lieu && <p className="text-[15px] text-gris-600">{r.lieu}</p>}</div>
      {r.type !== "travaux" && <Etiquette ton={r.statut === "confirme" ? "vert" : r.statut === "demande" ? "ambre" : "gris"}>{r.statut === "confirme" ? "Confirmé" : r.statut === "demande" ? "En attente" : "Pas possible"}</Etiquette>}
      {r.statut === "demande" && onAnnuler && <button type="button" className="min-h-11 px-2 font-semibold underline" onClick={onAnnuler}>Annuler</button>}
    </li>
  );
}

function Calendrier({ rdv, jour, onJour }: { rdv: RdvClient[]; jour: string; onJour: (j: string) => void }) {
  const auj = aujourdhui();
  const [mois, setMois] = useState(auj.slice(0, 7));
  const premier = new Date(`${mois}-01T12:00`);
  const jours = Array.from({ length: new Date(premier.getFullYear(), premier.getMonth() + 1, 0).getDate() }, (_, i) => `${mois}-${String(i + 1).padStart(2, "0")}`);
  const bouger = (n: number) => { const d = new Date(premier); d.setMonth(d.getMonth() + n); setMois(versISO(d).slice(0, 7)); };
  const fleche = "grid size-11 place-items-center rounded-lg border border-gris-300 hover:border-nuit-900 disabled:opacity-40";
  return (
    <div>
      <div className="mb-3 flex items-center justify-between"><button type="button" className={fleche} disabled={mois <= auj.slice(0, 7)} aria-label="Mois précédent" onClick={() => bouger(-1)}><ChevronLeft /></button>
        <p className="titre text-lg first-letter:uppercase" aria-live="polite">{premier.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</p>
        <button type="button" className={fleche} aria-label="Mois suivant" onClick={() => bouger(1)}><ChevronRight /></button></div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((j) => <span key={j} className="py-1 text-[13px] font-semibold text-gris-600" aria-hidden>{j}</span>)}
        {jours.map((j, i) => {
          const la = rdv.filter((r) => r.statut !== "refuse" && r.debut.slice(0, 10) <= j && r.fin.slice(0, 10) >= j);
          return (
            <button key={j} type="button" disabled={j <= auj} aria-pressed={j === jour} aria-label={`${dateLongue(j)}${la.length ? `, ${la.map((r) => RDV[r.type]).join(", ")}` : ""}`} onClick={() => onJour(j)} style={i === 0 ? { gridColumnStart: ((premier.getDay() + 6) % 7) + 1 } : undefined}
              className={`relative grid min-h-11 place-items-center rounded-lg font-semibold transition not-disabled:hover:bg-gris-100 disabled:text-gris-500 aria-pressed:!bg-orange-600 aria-pressed:text-white ${j === auj ? "border border-nuit-900" : ""}`}>
              {Number(j.slice(8))}{la.length > 0 && <span className={`absolute bottom-1 h-1 w-5 rounded-full ${j === jour ? "bg-white" : la.some((r) => r.type === "travaux") ? "bg-orange-500" : "bg-nuit-700"}`} />}
            </button>
          );
        })}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-5 text-[15px] text-gris-600"><span className="flex items-center gap-2"><i className="h-1 w-5 rounded-full bg-nuit-700" />Rendez-vous</span><span className="flex items-center gap-2"><i className="h-1 w-5 rounded-full bg-orange-500" />Travaux</span></p>
    </div>
  );
}

function RendezVous({ e, agir }: { e: EspaceClient; agir: Agir }) {
  const [jour, setJour] = useState("");
  const [creneau, setCreneau] = useState(-1);
  const [motif, setMotif] = useState("");
  const [occupe, setOccupe] = useState(false);
  const auj = aujourdhui();
  const venir = e.rdv.filter((r) => r.fin.slice(0, 10) >= auj);
  const passes = e.rdv.filter((r) => r.fin.slice(0, 10) < auj && r.statut === "confirme").reverse();
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <Bloc titre="Proposer un rendez-vous">
        <Calendrier rdv={e.rdv} jour={jour} onJour={setJour} />
        {jour ? (
          <form className="mt-5 grid gap-4 border-t border-gris-200 pt-5" onSubmit={async (x) => {
            x.preventDefault(); if (creneau < 0) return; setOccupe(true);
            const [a, b] = CRENEAUX[creneau];
            if (await agir(() => espace.demanderRdv(`${jour}T${a}`, `${jour}T${b}`, motif), "Demande envoyée. Nous vous confirmons le créneau ici.")) { setJour(""); setCreneau(-1); setMotif(""); }
            setOccupe(false);
          }}>
            <fieldset><legend className="mb-2 font-semibold first-letter:uppercase">{dateLongue(jour)}</legend><div className="grid grid-cols-2 gap-2">{CRENEAUX.map(([a, b], i) => <button key={a} type="button" aria-pressed={creneau === i} onClick={() => setCreneau(i)} className="min-h-12 rounded-lg border border-gris-300 font-semibold hover:border-nuit-900 aria-pressed:border-orange-600 aria-pressed:bg-orange-600 aria-pressed:text-white">{heure(a)} à {heure(b)}</button>)}</div></fieldset>
            <div><label htmlFor="motif" className="mb-1.5 block font-semibold">Pour parler de quoi ? <span className="font-normal text-gris-600">(facultatif)</span></label><input id="motif" className="champ" maxLength={500} value={motif} onChange={(x) => setMotif(x.target.value)} placeholder="Par exemple : choisir le carrelage" /></div>
            <button className="btn btn-orange" disabled={creneau < 0 || occupe}>{occupe ? "Envoi…" : "Demander ce rendez-vous"}</button>
          </form>
        ) : <p className="mt-4 text-gris-700">Touchez un jour pour choisir un créneau.</p>}
      </Bloc>
      <Bloc titre="À venir">
        {venir.length ? <ul className="divide-y divide-gris-200">{venir.map((r) => <LigneRdv key={r.id} r={r} onAnnuler={() => void agir(() => espace.annulerRdv(r.id), "Demande annulée.")} />)}</ul> : <p className="text-gris-600">Aucun rendez-vous prévu.</p>}
        {passes.length > 0 && <details className="mt-3"><summary className="inline-flex min-h-11 items-center font-semibold underline">Rendez-vous passés</summary><ul className="divide-y divide-gris-200">{passes.map((r) => <LigneRdv key={r.id} r={r} />)}</ul></details>}
      </Bloc>
    </div>
  );
}

function Documents({ e, agir, ecrire }: { e: EspaceClient; agir: Agir; ecrire: (t: string) => void }) {
  const { parametres: site } = useContenu();
  const [occupe, setOccupe] = useState("");
  const pdf = async (x: { genre: "devis"; doc: Devis } | { genre: "facture"; doc: Facture }) => {
    setOccupe(x.doc.id);
    await agir(async () => {
      if (x.genre === "devis" && x.doc.fichier) return telecharger(await magasin.lireFichier("prive", x.doc.fichier.path), x.doc.fichier.nom);
      const entree = x.genre === "devis" ? x : { ...x, paiements: e.paiements, origine: e.factures.find((f) => f.id === x.doc.avoir_de) };
      const logo = site.logo ? await magasin.lireFichier("public", site.logo).catch(() => null) : null;
      await telecharger(await creerPdf(entree, (x.genre === "facture" && x.doc.client_fige) || { ...e.client, notes: "", created_at: "" }, { site, facturation: e.facturation }, logo), nomPdf(entree));
    }, "", false);
    setOccupe("");
  };
  const bouton = (id: string, f: () => void, n: string | null) => <button type="button" className="btn btn-clair btn-petit" disabled={occupe === id} aria-label={`Télécharger ${n ?? ""}`} onClick={f}><Download className="size-5" aria-hidden />{occupe === id ? "Préparation…" : "PDF"}</button>;
  return (
    <div className="grid gap-6">
      <Bloc titre="Devis">
        {e.devis.length ? (
          <ul className="divide-y divide-gris-200">
            {e.devis.map((d) => { const s = statutDevis(d); const [l, ton] = DEVIS[s]; return (
              <li key={d.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
                <div className="min-w-0 flex-1 basis-60"><p className="text-lg font-semibold">{d.objet || "Devis"}</p><p className="chiffres text-gris-600">{d.numero}, {dateFr(d.date_emission)}{d.date_validite && ["envoye", "en_attente"].includes(s) && `, valable jusqu'au ${dateFr(d.date_validite)}`}</p></div>
                <span className="titre chiffres text-xl">{euros(d.total_ttc)}</span><Etiquette ton={ton}>{l}</Etiquette>
                <div className="flex gap-2">{bouton(d.id, () => void pdf({ genre: "devis", doc: d }), d.numero)}
                  <button type="button" className="btn btn-nuit btn-petit" onClick={() => ecrire(`Bonjour, au sujet du devis ${d.numero ?? ""} (${d.objet}) : `)}>Répondre</button></div>
              </li>); })}
          </ul>
        ) : <p className="text-gris-600">Vos devis apparaîtront ici dès que nous les aurons préparés.</p>}
      </Bloc>
      <Bloc titre="Factures">
        {e.factures.length ? (
          <ul className="divide-y divide-gris-200">
            {e.factures.map((f) => { const s = etatFacture(f, e.paiements); const reste = resteAPayer(f, e.paiements); return (
              <li key={f.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4">
                <div className="min-w-0 flex-1 basis-60"><p className="text-lg font-semibold">{TYPES_FACTURE[f.type]}{f.objet && ` : ${f.objet}`}</p><p className="chiffres text-gris-600">{f.numero}, {dateFr(f.date_emission)}{["a_payer", "partielle", "en_retard"].includes(s) && `, reste ${euros(reste)} à régler avant le ${dateFr(f.date_echeance)}`}</p></div>
                <span className="titre chiffres text-xl">{euros(f.total_ttc)}</span><Etiquette ton={ETATS_FACTURE[s].ton}>{ETATS_FACTURE[s].label}</Etiquette>
                {bouton(f.id, () => void pdf({ genre: "facture", doc: f }), f.numero)}
              </li>); })}
          </ul>
        ) : <p className="text-gris-600">Aucune facture pour l&apos;instant.</p>}
      </Bloc>
    </div>
  );
}

type Agir = (f: () => Promise<unknown>, message: string, relire?: boolean) => Promise<boolean>;
export function PageEspace() {
  const router = useRouter();
  const q = useSearchParams();
  const { parametres: site } = useContenu();
  const [e, setE] = useState<EspaceClient | null>(null);
  const [erreur, setErreur] = useState("");
  const [avis, setAvis] = useState<{ t: string; ko: boolean } | null>(null);
  const [visite, setVisite] = useState(false);
  const [sortir, setSortir] = useState(false);
  const [brouillon, setBrouillon] = useState("");
  const premiere = useRef(true);
  const onglet = ONGLETS.some(([k]) => k === q.get("onglet")) ? q.get("onglet")! : "accueil";
  const suite = q.get("suite")?.startsWith("/contact") ? q.get("suite")! : "/contact";
  const aller = (o: string) => router.push(`/espace?onglet=${o}`);

  const relire = useCallback(async () => {
    const x = await espace.charger();
    if (!x) return router.replace((await espace.session()) ? "/pro" : "/compte?mode=connexion");
    setE(x);
    setErreur("");
    // Première connexion : la vidéo de présentation s'ouvre toute seule, une seule fois.
    if (premiere.current && !x.visite_vue) setVisite(true);
    premiere.current = false;
  }, [router]);
  useEffect(() => {
    const lire = () => relire().catch((x) => setErreur(x instanceof Error ? x.message : "Chargement impossible."));
    void lire();
    return espace.ecouter(() => void lire());
  }, [relire]);
  useEffect(() => {
    if (!avis) return;
    const t = setTimeout(() => setAvis(null), avis.ko ? 9000 : 5000);
    return () => clearTimeout(t);
  }, [avis]);

  const nonLus = useMemo(() => e?.messages.filter((m) => m.auteur === "entreprise" && !m.lu_at).length ?? 0, [e]);
  useEffect(() => {
    if (onglet === "messages" && nonLus) espace.marquerLus().then(relire, () => undefined);
  }, [onglet, nonLus, relire]);

  const agir: Agir = async (f, message, rel = true) => {
    try {
      await f();
      if (rel) await relire();
      if (message) setAvis({ t: message, ko: false });
      return true;
    } catch (x) {
      setAvis({ t: x instanceof Error ? x.message : "L'opération a échoué.", ko: true });
      return false;
    }
  };
  if (!e)
    return <div className="grid min-h-[60vh] place-content-center justify-items-center gap-4 p-6 text-center"><Marque className={`h-12 ${erreur ? "" : "animate-pulse"}`} />{erreur ? <><p role="alert" className="text-lg font-semibold">{erreur}</p><button className="btn btn-orange" onClick={() => void relire().catch(() => undefined)}>Réessayer</button></> : <p role="status">Ouverture de votre espace…</p>}</div>;

  const fermerVisite = () => { setVisite(false); if (!e.visite_vue) void agir(() => espace.terminerVisite(), ""); };
  const prochain = e.rdv.find((r) => r.fin.slice(0, 10) >= aujourdhui() && r.statut === "confirme");
  const aEtudier = e.devis.filter((d) => ["envoye", "en_attente"].includes(statutDevis(d)));
  const aPayer = e.factures.filter((f) => ["a_payer", "partielle", "en_retard"].includes(etatFacture(f, e.paiements)));
  const etat: [string, string, string][] = [
    ...(nonLus ? [["messages", `${nonLus} nouveau${nonLus > 1 ? "x" : ""} message${nonLus > 1 ? "s" : ""}`, e.messages.filter((m) => m.auteur === "entreprise").at(-1)?.texte || "Une pièce jointe vous attend"] as [string, string, string]] : []),
    ...(aEtudier.length ? [["documents", aEtudier.length > 1 ? `${aEtudier.length} devis à étudier` : "Un devis à étudier", aEtudier.map((d) => d.objet).join(", ")] as [string, string, string]] : []),
    ...(aPayer.length ? [["documents", aPayer.length > 1 ? `${aPayer.length} factures à régler` : "Une facture à régler", `Reste ${euros(aPayer.reduce((s, f) => s + resteAPayer(f, e.paiements), 0))}`] as [string, string, string]] : []),
  ];
  const envoyer = async (t: string, f: File[]) => { await espace.envoyerMessage(t, f); setBrouillon(""); await relire(); };
  const lien = "flex min-h-14 w-full items-center gap-4 rounded-lg border border-gris-200 px-4 text-left text-lg font-semibold transition hover:border-nuit-900 hover:bg-gris-50";
  const contenu: Record<string, React.ReactNode> = {
    accueil: (
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid gap-6">
          {etat.length > 0 && <ul className="grid gap-3">{etat.map(([o, t, d]) => <li key={t}><button type="button" onClick={() => aller(o)} className="group flex w-full items-center gap-4 rounded-xl bg-nuit-900 p-5 text-left text-white transition hover:bg-nuit-700"><span className="min-w-0 flex-1"><strong className="titre block text-xl">{t}</strong><span className="block truncate text-nuit-300">{d}</span></span><ArrowRight className="shrink-0 text-orange-400 transition group-hover:translate-x-1" aria-hidden /></button></li>)}</ul>}
          <Bloc titre="Prochain rendez-vous" action={<button type="button" className="min-h-11 font-semibold underline" onClick={() => aller("rendez-vous")}>Calendrier</button>}>{prochain ? <ul><LigneRdv r={prochain} /></ul> : <p className="text-gris-600">Aucun rendez-vous confirmé pour l&apos;instant.</p>}</Bloc>
          <Bloc titre="Dernière demande">{e.demandes[0] ? <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{e.demandes[0].type_travaux}</p><p className="text-gris-600">Envoyée le {dateFr(e.demandes[0].created_at)}</p></div><Etiquette ton={DEMANDES[e.demandes[0].statut][1]}>{DEMANDES[e.demandes[0].statut][0]}</Etiquette></div> : <p className="text-gris-700">Décrivez vos travaux pour recevoir un premier devis.</p>}</Bloc>
        </div>
        <Bloc titre="Que voulez-vous faire ?">
          <div className="grid gap-2.5">
            <Link href={suite} className="btn btn-orange min-h-14 text-lg">Demander un devis</Link>
            <button type="button" className={lien} onClick={() => aller("messages")}><MessageCircle className="text-orange-600" aria-hidden />Écrire un message</button>
            <button type="button" className={lien} onClick={() => aller("rendez-vous")}><CalendarDays className="text-orange-600" aria-hidden />Proposer un rendez-vous</button>
            <button type="button" className={lien} onClick={() => setVisite(true)}><Play className="text-orange-600" aria-hidden />Revoir la vidéo</button>
          </div>
        </Bloc>
      </div>
    ),
    messages: (
      <section className="carte overflow-hidden"><h2 className="border-b border-gris-200 px-5 py-4 text-xl md:px-6">Vos échanges avec {interlocuteur(site)}</h2>
        <Discussion className="h-[calc(100dvh-24rem)] min-h-96" messages={e.messages} moi="client" brouillon={brouillon} vide="Une question sur votre projet ? Écrivez-nous ici, nous vous répondons au même endroit." onEnvoyer={envoyer} />
        {magasin.demo && <p className="border-t border-gris-200 bg-orange-50 px-5 py-3 text-[15px]">En démonstration, répondez à la place de l&apos;entreprise depuis <Link href="/pro/messages" className="font-semibold underline">Espace pro, Messages</Link>.</p>}</section>
    ),
    "rendez-vous": <RendezVous e={e} agir={agir} />,
    documents: <Documents e={e} agir={agir} ecrire={(t) => { setBrouillon(t); aller("messages"); }} />,
    demandes: (
      <Bloc titre="Mes demandes" action={<Link href="/contact" className="btn btn-orange btn-petit">Nouvelle demande</Link>}>
        {e.demandes.length ? <ul className="divide-y divide-gris-200">{e.demandes.map((d) => <li key={d.id} className="py-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-lg font-semibold">{d.type_travaux}</p><Etiquette ton={DEMANDES[d.statut][1]}>{DEMANDES[d.statut][0]}</Etiquette></div><p className="text-gris-600">Envoyée le {dateFr(d.created_at)}, {d.adresse}{d.fichiers.length > 0 && `, ${d.fichiers.length} fichier${d.fichiers.length > 1 ? "s" : ""}`}</p><p className="mt-2 whitespace-pre-line text-gris-700">{d.description}</p></li>)}</ul> : <p className="text-gris-600">Vous n&apos;avez pas encore envoyé de demande.</p>}
      </Bloc>
    ),
  };
  return (
    <div className="min-h-[calc(100dvh-4.5rem)] bg-gris-50 pb-24 md:pb-16">
      <div className="bg-nuit-900 text-white">
        <div className="cadre flex flex-wrap items-center justify-between gap-x-6 pt-7 pb-6 md:pt-10 md:pb-7">
          <h1 className="text-3xl md:text-4xl">Bonjour {e.client.prenom || nomClient(e.client)}</h1>
          <button type="button" className="btn btn-petit -mr-4 text-nuit-300 hover:text-white" onClick={() => setSortir(true)}><LogOut className="size-5" aria-hidden />Déconnexion</button>
        </div>
        <nav className="cadre hidden gap-1 md:flex" aria-label="Mon espace">
          {ONGLETS.map(([k, t]) => <button key={k} type="button" aria-current={onglet === k ? "page" : undefined} onClick={() => aller(k)} className="flex min-h-13 items-center gap-2 rounded-t-lg px-4 font-semibold text-nuit-300 hover:text-white aria-[current]:bg-gris-50 aria-[current]:text-nuit-900 lg:px-5">{t}{k === "messages" && nonLus > 0 && <span className="grid size-6 place-items-center rounded-full bg-orange-600 text-sm text-white">{nonLus}<span className="sr-only"> non lus</span></span>}</button>)}
        </nav>
      </div>
      <div className="cadre pt-6 md:pt-8">{contenu[onglet]}</div>
      <nav className="barre-basse fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-gris-200 bg-white pb-[max(env(safe-area-inset-bottom),var(--badge,0px))] md:hidden" aria-label="Mon espace">
        {ONGLETS.map(([k, , t, I]) => <button key={k} type="button" aria-current={onglet === k ? "page" : undefined} onClick={() => aller(k)} className="relative flex min-h-15 flex-col items-center justify-center gap-0.5 text-[12px] font-semibold text-gris-600 aria-[current]:text-orange-700"><I className="size-6" aria-hidden />{t}{k === "messages" && nonLus > 0 && <span className="absolute top-1.5 right-1/4 size-3 rounded-full border-2 border-white bg-orange-600" />}</button>)}
      </nav>
      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[calc(5rem+var(--badge,0px))] z-50 flex justify-center md:bottom-6">{avis && <p role={avis.ko ? "alert" : "status"} className={`max-w-lg rounded-lg px-5 py-3.5 font-semibold text-white shadow-haut ${avis.ko ? "bg-[#8f1623]" : "bg-nuit-900"}`}>{avis.t}</p>}</div>
      {visite && <VisiteGuidee prenom={e.client.prenom} nom={site.nom} onFermer={fermerVisite} action={{ texte: e.demandes.length ? "Écrire un message" : "Demander un devis", faire: () => { fermerVisite(); router.push(e.demandes.length ? "/espace?onglet=messages" : suite); } }} />}
      {sortir && <Fenetre titre="Se déconnecter ?" etroite onFermer={() => setSortir(false)}><div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button className="btn btn-clair" onClick={() => setSortir(false)}>Annuler</button><button className="btn btn-orange" onClick={() => { espace.deconnecter().then(() => { router.replace("/"); router.refresh(); }, () => setSortir(false)); }}>Se déconnecter</button></div></Fenetre>}
    </div>
  );
}
