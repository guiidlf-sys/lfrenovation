"use client";
import FullCalendar from "@fullcalendar/react";
import dayGrid from "@fullcalendar/daygrid";
import timeGrid from "@fullcalendar/timegrid";
import list from "@fullcalendar/list";
import interaction, { type EventResizeDoneArg } from "@fullcalendar/interaction";
import fr from "@fullcalendar/core/locales/fr";
import type { EventDropArg, EventInput } from "@fullcalendar/core";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import type { Evenement, TypeEvenement } from "@/lib/types";
import { estDue, statutDevis } from "@/lib/calculs";
import { ajouterJours, aujourdhui, dateLongue, depuisISO, heureFr, nomClient, versISO, versISOHeure } from "@/lib/format";
import { TYPES_EVENEMENT } from "@/lib/libelles";
import { usePro } from "./donnees";
import { ChoixChantier, ChoixClient } from "./partages";
import { Champ, Choix, Fenetre, Lien, Saisie, Tete, Texte } from "./ui";

const VUES = [["timeGridDay", "Jour"], ["timeGridWeek", "Semaine"], ["dayGridMonth", "Mois"], ["listMonth", "Liste"]] as const;
const TYPES = Object.keys(TYPES_EVENEMENT) as TypeEvenement[];

export function Calendrier() {
  const { db, enregistrer, dire, aller } = usePro();
  const ref = useRef<FullCalendar>(null);
  const [vue, setVue] = useState<string>("dayGridMonth");
  const [titre, setTitre] = useState("");
  const [edite, setEdite] = useState<Evenement | null>(null);
  const [caches, setCaches] = useState<TypeEvenement[]>([]);
  const params = useSearchParams();
  const router = useRouter();
  const neuf = (debut = `${aujourdhui()}T09:00`, fin?: string, journee = false): Evenement => ({ id: crypto.randomUUID(), titre: "", type: "rdv_client", debut, fin: fin ?? (journee ? debut : `${debut.slice(0, 11)}${String(Math.min(23, Number(debut.slice(11, 13)) + 1)).padStart(2, "0")}:${debut.slice(14, 16)}`), journee, client_id: null, chantier_id: null, lieu: "", notes: "", statut: "confirme", motif: "", created_at: new Date().toISOString() });
  const changerVue = (v: string) => { setVue(v); ref.current?.getApi().changeView(v); };
  useEffect(() => {
    if (matchMedia("(max-width: 767px)").matches) queueMicrotask(() => changerVue("listMonth"));
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (params.get("nouveau")) setEdite(neuf());
    // Depuis le tableau de bord : ouvre la plus ancienne demande de rendez-vous.
    if (params.get("demande")) setEdite(db.evenements.filter((x) => x.statut === "demande").sort((a, b) => a.created_at.localeCompare(b.created_at))[0] ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  /** Événements saisis à la main, plus les dates des chantiers, devis et factures. */
  const evenements = useMemo(() => {
    const client = (id: string | null) => db.clients.find((c) => c.id === id);
    const e: (EventInput & { type: TypeEvenement })[] = db.evenements.filter((x) => x.statut !== "refuse").map((x) => ({ id: `e:${x.id}`, title: `${x.statut === "demande" ? "À confirmer : " : ""}${x.titre}`, classNames: x.statut === "demande" ? ["a-confirmer"] : [], start: x.debut, end: x.journee ? ajouterJours(x.fin.slice(0, 10), 1) : x.fin, allDay: x.journee, type: x.type }));
    for (const c of db.chantiers) if (c.date_debut && c.statut !== "termine" && vue === "listMonth") {
      // En liste, seuls le début et la fin comptent : pas une ligne par jour.
      e.push({ id: `c:${c.id}:debut`, title: `Début des travaux : ${c.nom}`, start: c.date_debut, allDay: true, type: "travaux" });
      if (c.date_fin && c.date_fin !== c.date_debut) e.push({ id: `c:${c.id}:fin`, title: `Fin des travaux : ${c.nom}`, start: c.date_fin, allDay: true, type: "travaux" });
    } else if (c.date_debut && c.statut !== "termine") e.push({ id: `c:${c.id}`, title: `Travaux : ${c.nom}`, start: c.date_debut, end: ajouterJours(c.date_fin ?? c.date_debut, 1), allDay: true, type: "travaux" });
    for (const d of db.devis) if (d.date_validite && ["envoye", "en_attente"].includes(statutDevis(d))) e.push({ id: `d:${d.id}`, title: `Fin de validité ${d.numero}, ${nomClient(client(d.client_id))}`, start: d.date_validite, allDay: true, type: "echeance_devis", durationEditable: false });
    for (const f of db.factures) if (estDue(f, db.paiements)) e.push({ id: `f:${f.id}`, title: `À payer ${f.numero}, ${nomClient(f.client_fige)}`, start: f.date_echeance, allDay: true, type: "echeance_facture", editable: false });
    return e.filter((x) => !caches.includes(x.type)).map((x) => ({ ...x, backgroundColor: TYPES_EVENEMENT[x.type].couleur }));
  }, [db, caches, vue]);

  const deplacer = async (a: EventDropArg | EventResizeDoneArg) => {
    const [genre, id] = a.event.id.split(":");
    const debut = a.event.start!;
    const journee = a.event.allDay;
    const finJour = a.event.end ? ajouterJours(versISO(a.event.end), -1) : versISO(debut);
    let ok: unknown = null;
    if (genre === "e") {
      const x = db.evenements.find((y) => y.id === id)!;
      ok = await enregistrer("evenements", { ...x, journee, debut: journee ? versISO(debut) : versISOHeure(debut), fin: journee ? finJour : versISOHeure(a.event.end ?? new Date(debut.getTime() + 36e5)) }, "Événement déplacé.");
    } else if (genre === "c" && journee) {
      const x = db.chantiers.find((y) => y.id === id)!;
      ok = await enregistrer("chantiers", { ...x, date_debut: versISO(debut), date_fin: finJour }, "Dates du chantier modifiées.");
    } else if (genre === "d" && journee) {
      const x = db.devis.find((y) => y.id === id)!;
      if (versISO(debut) < x.date_emission) dire("La validité ne peut pas précéder la date du devis.", true);
      else ok = await enregistrer("devis", { ...x, date_validite: versISO(debut) }, "Date de validité du devis modifiée.");
    }
    if (!ok) a.revert();
  };
  const api = () => ref.current!.getApi();
  return (
    <>
      <Tete titre="Calendrier"><button className="btn btn-orange" onClick={() => setEdite(neuf())}><Plus className="size-5" aria-hidden />Nouvel événement</button></Tete>
      <div className="carte p-3 md:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1"><button className="grid size-11 place-items-center rounded-lg border border-gris-300 hover:border-nuit-900" aria-label="Période précédente" onClick={() => api().prev()}><ChevronLeft /></button><button className="btn btn-clair btn-petit" onClick={() => api().today()}>Aujourd&apos;hui</button><button className="grid size-11 place-items-center rounded-lg border border-gris-300 hover:border-nuit-900" aria-label="Période suivante" onClick={() => api().next()}><ChevronRight /></button></div>
          <h2 className="order-first w-full text-xl first-letter:uppercase sm:order-none sm:w-auto md:text-2xl" aria-live="polite">{titre}</h2>
          <div className="flex w-full rounded-lg bg-gris-100 p-1 sm:ml-auto sm:w-auto" role="group" aria-label="Affichage">{VUES.map(([v, t]) => <button key={v} aria-pressed={vue === v} onClick={() => changerVue(v)} className="min-h-11 flex-1 rounded-md px-3 font-semibold text-gris-700 aria-pressed:bg-white aria-pressed:text-nuit-900 aria-pressed:shadow-doux sm:px-4">{t}</button>)}</div>
        </div>
        <FullCalendar ref={ref} plugins={[dayGrid, timeGrid, list, interaction]} locale={fr} initialView="dayGridMonth" headerToolbar={false} height="auto" datesSet={(i) => setTitre(i.view.title)}
          events={evenements} editable selectable selectMirror longPressDelay={350} nowIndicator eventTimeFormat={{ hour: "2-digit", minute: "2-digit" }} dayMaxEvents={4} slotMinTime="06:00:00" slotMaxTime="21:00:00" scrollTime="07:30:00" eventDisplay="block" noEventsText="Rien de prévu sur cette période"
          select={(s) => { setEdite(s.allDay ? neuf(versISO(s.start), ajouterJours(versISO(s.end), -1), true) : neuf(versISOHeure(s.start), versISOHeure(s.end))); api().unselect(); }}
          eventDrop={(a) => void deplacer(a)} eventResize={(a) => void deplacer(a)}
          eventClick={(a) => { const [g, id] = a.event.id.split(":"); if (g === "e") setEdite(db.evenements.find((x) => x.id === id)!); else void aller(`/pro/${{ c: "chantiers", d: "devis", f: "factures" }[g]}/${id}`); }} />
        <div className="mt-5 flex flex-wrap gap-2 border-t border-gris-200 pt-4" role="group" aria-label="Types d'événements affichés">
          {TYPES.map((t) => <button key={t} aria-pressed={!caches.includes(t)} onClick={() => setCaches((c) => (c.includes(t) ? c.filter((x) => x !== t) : [...c, t]))} className="flex min-h-11 items-center gap-2 rounded-lg border border-gris-200 px-3 text-[15px] font-semibold hover:border-nuit-900 aria-[pressed=false]:text-gris-500 aria-[pressed=false]:line-through"><span className="size-3 rounded-sm" style={{ background: TYPES_EVENEMENT[t].couleur, opacity: caches.includes(t) ? 0.3 : 1 }} />{TYPES_EVENEMENT[t].label}</button>)}
        </div>
      </div>
      <p className="mt-3 text-gris-600">Faites glisser un événement pour changer sa date (sur téléphone, appuyez longuement d&apos;abord). Les échéances de facture ne se déplacent pas, car une facture émise est définitive.</p>
      {edite && <FenetreEvenement key={edite.id} initial={edite} existe={db.evenements.some((x) => x.id === edite.id)} onFermer={() => { setEdite(null); if (params.get("nouveau") || params.get("demande")) router.replace("/pro/calendrier"); }} />}
    </>
  );
}

function FenetreEvenement({ initial, existe, onFermer }: { initial: Evenement; existe: boolean; onFermer: () => void }) {
  const { db, enregistrer, supprimer, demander, dire } = usePro();
  const [e, setE] = useState(initial);
  const m = <K extends keyof Evenement>(k: K, v: Evenement[K]) => setE((x) => ({ ...x, [k]: v }));
  const format = e.journee ? "date" : "datetime-local";
  /** En déplaçant le début, la durée est conservée. */
  const debut = (v: string) => { if (!v) return; const d = depuisISO(e.fin).getTime() - depuisISO(e.debut).getTime(); const f = new Date(depuisISO(v).getTime() + d); setE({ ...e, debut: v, fin: e.journee ? versISO(f) : versISOHeure(f) }); };
  const repondre = async (statut: "confirme" | "refuse") => { if (await enregistrer("evenements", { ...e, titre: e.titre.trim() || initial.titre, statut }, statut === "confirme" ? "Rendez-vous confirmé. Le client le voit dans son espace." : "Créneau refusé. Le client est prévenu dans son espace.")) onFermer(); };
  const avecCompte = db.comptes_clients.some((k) => k.client_id === e.client_id);
  return (
    <Fenetre titre={initial.statut === "demande" ? "Rendez-vous demandé" : existe ? "Modifier l'événement" : "Nouvel événement"} onFermer={onFermer}>
      {initial.statut === "demande" && (
        <div className="mb-6 rounded-xl bg-orange-50 p-4 md:p-5">
          <p className="text-lg font-semibold first-letter:uppercase">{dateLongue(initial.debut)}, {heureFr(initial.debut)} à {heureFr(initial.fin)}</p>
          {initial.motif && <p className="mt-1">« {initial.motif} »</p>}
          <p className="mt-1 text-gris-700">Vous pouvez changer l&apos;heure ci-dessous avant de confirmer.</p>
          <div className="mt-4 flex flex-wrap gap-2"><button type="button" className="btn btn-orange" onClick={() => void repondre("confirme")}>Confirmer</button><button type="button" className="btn btn-clair" onClick={() => void repondre("refuse")}>Refuser ce créneau</button>{e.client_id && <Lien href={`/pro/messages?client=${e.client_id}`} className="btn btn-clair">Écrire au client</Lien>}</div>
        </div>
      )}
      <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={async (x) => { x.preventDefault(); if (e.fin < e.debut) return dire("La fin doit suivre le début.", true); if (await enregistrer("evenements", { ...e, titre: e.titre.trim() }, existe ? "Événement modifié." : "Événement ajouté.")) onFermer(); }}>
        <Champ label="Titre" className="sm:col-span-2"><Saisie required pattern=".*\S.*" valeur={e.titre} onValeur={(v) => m("titre", v)} placeholder="Par exemple : visite chez M. Martin" /></Champ>
        <Champ label="Type"><Choix valeur={e.type} onValeur={(v) => m("type", v as TypeEvenement)} options={TYPES.map((t) => [t, TYPES_EVENEMENT[t].label] as const)} /></Champ>
        <label className="flex min-h-12 items-center gap-3 self-end font-semibold"><input type="checkbox" className="size-6 accent-orange-600" checked={e.journee} onChange={(x) => { const j = x.target.checked; setE({ ...e, journee: j, debut: j ? e.debut.slice(0, 10) : `${e.debut.slice(0, 10)}T09:00`, fin: j ? e.fin.slice(0, 10) : `${e.fin.slice(0, 10)}T10:00` }); }} />Toute la journée</label>
        <Champ label="Début"><Saisie type={format} required valeur={e.debut} onValeur={debut} /></Champ>
        <Champ label="Fin"><Saisie type={format} required min={e.debut} valeur={e.fin} onValeur={(v) => v && m("fin", v)} /></Champ>
        <div className="sm:col-span-2"><ChoixClient valeur={e.client_id} onValeur={(id, c) => setE((x) => ({ ...x, client_id: id, lieu: x.lieu || (c ? [c.adresse, c.ville].filter(Boolean).join(", ") : "") }))} /></div>
        <ChoixChantier valeur={e.chantier_id} onValeur={(v) => setE((x) => ({ ...x, chantier_id: v, lieu: x.lieu || (db.chantiers.find((c) => c.id === v)?.adresse ?? "") }))} clientId={e.client_id} />
        <Champ label="Lieu"><Saisie valeur={e.lieu} onValeur={(v) => m("lieu", v)} /></Champ>
        <Champ label="Notes" className="sm:col-span-2"><Texte valeur={e.notes} onValeur={(v) => m("notes", v)} /></Champ>
        {avecCompte && ["rdv_client", "visite", "travaux"].includes(e.type) && <p className="text-[15px] text-gris-600 sm:col-span-2">Le client voit la date, l&apos;heure et le lieu dans son espace. Le titre et les notes restent privés.</p>}
        <div className="flex flex-col-reverse gap-3 sm:col-span-2 sm:flex-row">
          {existe && <button type="button" className="btn text-[#96182a] hover:bg-[#fde4e6]" onClick={async () => { if (await demander({ titre: "Supprimer cet événement ?", texte: e.titre, oui: "Supprimer", danger: true }) && await supprimer("evenements", e.id, "Événement supprimé.")) onFermer(); }}><Trash2 className="size-5" aria-hidden />Supprimer</button>}
          <button className="btn btn-orange sm:ml-auto">Enregistrer</button>
        </div>
      </form>
    </Fenetre>
  );
}
