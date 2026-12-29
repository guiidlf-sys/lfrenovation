"use client";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, CalendarDays, Phone } from "lucide-react";
import { avancement, estDue, etatFacture, resteAPayer, statutDevis } from "@/lib/calculs";
import { ajouterJours, aujourdhui, dateFr, dateLongue, euros, eurosRond, heureFr, nomClient, salut, telLien } from "@/lib/format";
import { TYPES_EVENEMENT } from "@/lib/libelles";
import { usePro } from "./donnees";
import { Bloc, Choix, Etiquette, Lien, Tete } from "./ui";

const SERIES = [{ cle: "accepte", nom: "Devis acceptés (TTC)", couleur: "#2456a6" }, { cle: "encaisse", nom: "Encaissements", couleur: "#e8641b" }] as const;
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

function Bulle({ active, payload, label }: { active?: boolean; payload?: readonly { value?: unknown; dataKey?: unknown }[]; label?: string | number }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-gris-200 bg-white p-3 shadow-doux">
      <p className="mb-1 font-semibold">{label}</p>
      {SERIES.map((s) => <p key={s.cle} className="chiffres flex items-center gap-2 text-[15px]"><span className="h-0.5 w-4" style={{ background: s.couleur }} /><strong>{euros(Number(payload.find((p) => p.dataKey === s.cle)?.value ?? 0))}</strong><span className="text-gris-600">{s.nom}</span></p>)}
    </div>
  );
}

function Graphique() {
  const { db } = usePro();
  const annee = aujourdhui().slice(0, 4);
  const annees = useMemo(() => {
    const s = new Set([annee, ...db.devis.map((d) => (d.date_reponse ?? d.date_emission).slice(0, 4)), ...db.paiements.map((p) => p.date.slice(0, 4))]);
    return [...s].sort().reverse();
  }, [db.devis, db.paiements, annee]);
  const [periode, setPeriode] = useState("12");
  const donnees = useMemo(() => {
    const cles: [string, string][] =
      periode === "annees" ? [...annees].reverse().slice(-6).map((a) => [a, a])
      : periode === "12" ? Array.from({ length: 12 }, (_, i) => { const d = new Date(Number(annee), Number(aujourdhui().slice(5, 7)) - 12 + i, 1); return [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, `${MOIS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`]; })
      : MOIS.map((m, i) => [`${periode}-${String(i + 1).padStart(2, "0")}`, m]);
    return cles.map(([k, nom]) => ({
      nom,
      accepte: Math.round(db.devis.filter((d) => d.statut === "accepte" && (d.date_reponse ?? d.date_emission).startsWith(k)).reduce((s, d) => s + d.total_ttc, 0) * 100) / 100,
      encaisse: Math.round(db.paiements.filter((p) => p.date.startsWith(k)).reduce((s, p) => s + p.montant, 0) * 100) / 100,
    }));
  }, [db.devis, db.paiements, periode, annees, annee]);
  return (
    <Bloc titre="Activité" actions={<Choix aria-label="Période du graphique" className="!w-auto" valeur={periode} onValeur={setPeriode} options={[["12", "12 derniers mois"], ...annees.map((a) => [a, `Année ${a}`] as const), ["annees", "Par année"]]} />}>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-gris-700">
        {SERIES.map((s) => <li key={s.cle} className="flex items-center gap-2"><span className="size-3 rounded-sm" style={{ background: s.couleur }} />{s.nom} : <strong className="chiffres text-nuit-900">{eurosRond(donnees.reduce((t, d) => t + d[s.cle], 0))}</strong></li>)}
      </ul>
      <div className="h-72" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={donnees} barGap={2} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#dce1e8" />
            <XAxis dataKey="nom" tickLine={false} axisLine={{ stroke: "#c2cad5" }} tick={{ fill: "#505c6e", fontSize: 13 }} interval="preserveStartEnd" minTickGap={14} />
            <YAxis width={56} tickLine={false} axisLine={false} tick={{ fill: "#505c6e", fontSize: 13 }} tickCount={5} tickFormatter={(v: number) => (v >= 1000 ? `${String(v / 1000).replace(".", ",")} k€` : `${v} €`)} />
            <Tooltip cursor={{ fill: "#f5f6f8" }} content={<Bulle />} />
            {SERIES.map((s) => <Bar key={s.cle} dataKey={s.cle} fill={s.couleur} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3">
        <summary className="inline-flex min-h-11 items-center font-semibold underline">Voir les chiffres</summary>
        <div className="overflow-x-auto"><table className="chiffres w-full text-left"><thead><tr className="border-b border-gris-300"><th className="py-2">Période</th>{SERIES.map((s) => <th key={s.cle} className="py-2 text-right">{s.nom}</th>)}</tr></thead>
          <tbody>{donnees.map((d) => <tr key={d.nom} className="border-b border-gris-200"><td className="py-2">{d.nom}</td><td className="text-right">{euros(d.accepte)}</td><td className="text-right">{euros(d.encaisse)}</td></tr>)}</tbody></table></div>
      </details>
    </Bloc>
  );
}

export function TableauDeBord() {
  const { db, session } = usePro();
  const jour = aujourdhui();
  const s = useMemo(() => {
    const par = (x: string[]) => db.devis.filter((d) => x.includes(statutDevis(d)));
    const dues = db.factures.filter((f) => estDue(f, db.paiements));
    return {
      total: db.devis.length, attente: par(["envoye", "en_attente"]), acceptes: par(["accepte"]), refuses: par(["refuse"]), dues,
      retard: dues.filter((f) => etatFacture(f, db.paiements) === "en_retard"),
      encaisse: db.paiements.reduce((t, p) => t + p.montant, 0),
      montantDu: dues.reduce((t, f) => t + resteAPayer(f, db.paiements), 0),
      chantiers: db.chantiers.filter((c) => c.statut === "en_cours"),
      nouvelles: db.demandes.filter((d) => d.statut === "nouvelle").sort((a, b) => b.created_at.localeCompare(a.created_at)),
      aConfirmer: db.evenements.filter((e) => e.statut === "demande"),
      messages: db.messages.filter((m) => m.auteur === "client" && !m.lu_at),
      rdv: db.evenements.filter((e) => e.statut === "confirme" && e.fin.slice(0, 10) >= jour && ["rdv_client", "visite", "rappel"].includes(e.type)).sort((a, b) => a.debut.localeCompare(b.debut)).slice(0, 5),
      expirent: par(["envoye", "en_attente"]).filter((d) => d.date_validite && d.date_validite <= ajouterJours(jour, 7)),
    };
  }, [db, jour]);
  const heure = new Date().getHours();
  const aFaire: { href: string; t: string; d: string }[] = [
    ...(s.nouvelles.length ? [{ href: "/pro/demandes", t: `${s.nouvelles.length} nouvelle${s.nouvelles.length > 1 ? "s" : ""} demande${s.nouvelles.length > 1 ? "s" : ""}`, d: `${s.nouvelles.map((x) => `${x.prenom} ${x.nom}`).slice(0, 2).join(", ")} à rappeler` }] : []),
    ...(s.messages.length ? [{ href: "/pro/messages", t: `${s.messages.length} message${s.messages.length > 1 ? "s" : ""} non lu${s.messages.length > 1 ? "s" : ""}`, d: [...new Set(s.messages.map((m) => nomClient(db.clients.find((c) => c.id === m.client_id))))].slice(0, 2).join(", ") }] : []),
    ...(s.aConfirmer.length ? [{ href: "/pro/calendrier?demande=1", t: `${s.aConfirmer.length} rendez-vous à confirmer`, d: s.aConfirmer.map((e) => nomClient(db.clients.find((c) => c.id === e.client_id))).slice(0, 2).join(", ") }] : []),
    ...(s.retard.length ? [{ href: "/pro/factures?etat=en_retard", t: `${s.retard.length} facture${s.retard.length > 1 ? "s" : ""} en retard`, d: `${euros(s.retard.reduce((t, f) => t + resteAPayer(f, db.paiements), 0))} à réclamer` }] : []),
    ...(s.expirent.length ? [{ href: "/pro/devis?statut=attente", t: `${s.expirent.length} devis expire${s.expirent.length > 1 ? "nt" : ""} bientôt`, d: s.expirent.map((d) => d.numero).slice(0, 2).join(", ") }] : []),
  ];
  const stat = (href: string, titre: string, valeur: string | number, detail?: string) => (
    <Lien href={href} className="group flex flex-col bg-white p-4 transition hover:bg-orange-50 md:p-5">
      <span className="text-gris-700">{titre}</span>
      <span className="titre mt-1 text-2xl md:text-3xl">{valeur}</span>
      {detail && <span className="chiffres mt-0.5 text-[15px] text-gris-600">{detail}</span>}
    </Lien>
  );
  const somme = (l: { total_ttc: number }[]) => l.reduce((t, d) => t + d.total_ttc, 0);
  return (
    <>
      <Tete titre={`${salut(heure)}${session.prenom ? ` ${session.prenom}` : ""}`} />
      {aFaire.length > 0 ? (
        <ul className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">
          {aFaire.map((a) => (
            <li key={a.href}><Lien href={a.href} className="group flex h-full items-center gap-3 rounded-xl bg-nuit-900 p-4 text-white transition hover:bg-nuit-700 md:p-5"><span className="min-w-0 flex-1"><strong className="titre block text-lg">{a.t}</strong><span className="block truncate text-nuit-300">{a.d}</span></span><ArrowRight className="shrink-0 text-orange-400 transition group-hover:translate-x-1" aria-hidden /></Lien></li>
          ))}
        </ul>
      ) : <p className="mb-6 text-lg text-gris-700">Rien d&apos;urgent : pas de nouvelle demande, pas de message, pas de facture en retard.</p>}
      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-gris-200 bg-gris-200 lg:grid-cols-4">
        {stat("/pro/factures", "Encaissé", eurosRond(s.encaisse), "depuis le début")}
        {stat("/pro/factures?etat=dues", "Factures impayées", s.dues.length, `${euros(s.montantDu)} à recevoir`)}
        {stat("/pro/devis?statut=accepte", "Montant des devis acceptés", eurosRond(somme(s.acceptes)), "TTC")}
        {stat("/pro/chantiers?statut=en_cours", "Chantiers en cours", s.chantiers.length)}
        {stat("/pro/devis", "Devis au total", s.total)}
        {stat("/pro/devis?statut=attente", "En attente de réponse", s.attente.length, euros(somme(s.attente)))}
        {stat("/pro/devis?statut=accepte", "Acceptés", s.acceptes.length)}
        {stat("/pro/devis?statut=refuse", "Refusés", s.refuses.length, euros(somme(s.refuses)))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="min-w-0 space-y-6">
          <Graphique />
          <Bloc titre="Chantiers en cours" actions={<Lien href="/pro/chantiers" className="font-semibold underline">Tous les chantiers</Lien>}>
            {s.chantiers.length ? (
              <ul className="divide-y divide-gris-200">
                {s.chantiers.map((c) => { const a = avancement(c); return (
                  <li key={c.id}><Lien href={`/pro/chantiers/${c.id}`} className="block py-3.5 hover:text-orange-700"><span className="flex justify-between gap-3 font-semibold"><span>{c.nom}</span><span className="chiffres">{a} %</span></span>
                    <span className="mt-2 block h-2 overflow-hidden rounded-full bg-gris-200"><span className="block h-full rounded-full bg-orange-500" style={{ width: `${a}%` }} /></span>
                    <span className="mt-1.5 block text-[15px] text-gris-600">Fin prévue le {dateFr(c.date_fin)}</span></Lien></li>); })}
              </ul>
            ) : <p className="text-gris-600">Aucun chantier en cours.</p>}
          </Bloc>
        </div>
        <div className="space-y-6">
          <Bloc titre="Prochains rendez-vous" actions={<Lien href="/pro/calendrier" className="font-semibold underline">Calendrier</Lien>}>
            {s.rdv.length ? (
              <ul className="space-y-1">
                {s.rdv.map((e) => (
                  <li key={e.id} className="flex gap-3 py-2"><span className="mt-1.5 size-3 shrink-0 rounded-sm" style={{ background: TYPES_EVENEMENT[e.type].couleur }} aria-hidden /><div><p className="font-semibold">{e.titre}</p><p className="text-[15px] text-gris-600 first-letter:uppercase">{dateLongue(e.debut)}{!e.journee && ` à ${heureFr(e.debut)}`}</p>{e.lieu && <p className="text-[15px] text-gris-600">{e.lieu}</p>}</div></li>
                ))}
              </ul>
            ) : <p className="flex items-center gap-2 text-gris-600"><CalendarDays className="size-5" aria-hidden />Rien de prévu.</p>}
          </Bloc>
          <Bloc titre="Nouvelles demandes" actions={<Lien href="/pro/demandes" className="font-semibold underline">Toutes</Lien>}>
            {s.nouvelles.length ? (
              <ul className="divide-y divide-gris-200">
                {s.nouvelles.slice(0, 4).map((d) => (
                  <li key={d.id} className="flex items-center gap-3 py-3"><Lien href={`/pro/demandes?id=${d.id}`} className="min-w-0 flex-1 hover:text-orange-700"><strong className="block">{nomClient({ ...d, societe: "" })}</strong><span className="block truncate text-[15px] text-gris-600">{d.type_travaux}</span></Lien><a href={telLien(d.telephone)} className="btn btn-clair btn-petit" aria-label={`Appeler ${d.prenom} ${d.nom}`}><Phone className="size-5" aria-hidden /></a></li>
                ))}
              </ul>
            ) : <p className="text-gris-600">Pas de nouvelle demande.</p>}
          </Bloc>
          {s.retard.length > 0 && (
            <Bloc titre="Paiements en retard">
              <ul className="divide-y divide-gris-200">{s.retard.map((f) => <li key={f.id}><Lien href={`/pro/factures/${f.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-orange-700"><span><strong className="block">{f.numero}</strong><span className="text-[15px] text-gris-600">{nomClient(f.client_fige)}, échéance {dateFr(f.date_echeance)}</span></span><Etiquette ton="rouge">{euros(resteAPayer(f, db.paiements))}</Etiquette></Lien></li>)}</ul>
            </Bloc>
          )}
        </div>
      </div>
    </>
  );
}
