"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FileText, Mail, MessageCircle, Phone, Trash2, UserPlus } from "lucide-react";
import type { Client, Demande, StatutDemande } from "@/lib/types";
import { correspond, dateFr, dateLongue, decouperAdresse, telLien } from "@/lib/format";
import { STATUTS_DEMANDE } from "@/lib/libelles";
import { magasin } from "@/lib/store";
import { clientVide } from "./actions";
import { usePro } from "./donnees";
import { LigneFichier } from "./partages";
import { Bloc, Champ, Choix, Etiquette, Fenetre, Filtres, Lien, Recherche, Tete, Vide } from "./ui";

export function DemandesRecues() {
  const router = useRouter();
  const { db } = usePro();
  const params = useSearchParams();
  const [filtre, setFiltre] = useState<"actives" | StatutDemande>("actives");
  const [rech, setRech] = useState("");
  const [ouverte, setOuverte] = useState<string | null>(null);
  const demandee = params.get("id");
  useEffect(() => { if (demandee) setOuverte(demandee); }, [demandee]);
  const passe = (d: Demande, f: typeof filtre) => (f === "actives" ? d.statut !== "archivee" : d.statut === f);
  const vues = db.demandes.filter((d) => passe(d, filtre) && correspond(rech, d.nom, d.prenom, d.telephone, d.email, d.adresse, d.type_travaux, d.description)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const d = db.demandes.find((x) => x.id === ouverte);
  return (
    <>
      <Tete titre="Demandes reçues" />
      <Filtres label="Filtrer par statut" valeur={filtre} onValeur={setFiltre} options={[{ v: "actives", t: "À suivre", n: db.demandes.filter((x) => passe(x, "actives")).length }, ...(Object.keys(STATUTS_DEMANDE) as StatutDemande[]).map((s) => ({ v: s, t: `${STATUTS_DEMANDE[s].label}s`, n: db.demandes.filter((x) => x.statut === s).length })).map((o) => (o.v === "en_cours" ? { ...o, t: "En cours" } : o))]} />
      <div className="my-4 flex"><Recherche valeur={rech} onValeur={setRech} placeholder="Nom, ville, type de travaux" /></div>
      {vues.length ? (
        <ul className="grid gap-3">
          {vues.map((x) => (
            <li key={x.id} className={`carte flex items-center gap-2 pr-3 transition hover:border-nuit-900 ${x.statut === "nouvelle" ? "border-orange-500 bg-orange-50" : ""}`}>
              <button className="grid min-w-0 flex-1 gap-1 p-4 text-left md:grid-cols-[1.2fr_1.6fr_auto] md:items-center md:gap-4" onClick={() => setOuverte(x.id)}>
                <span><strong className="block text-lg">{x.prenom} {x.nom}</strong><span className="text-[15px] text-gris-600">{dateFr(x.created_at)}</span></span>
                <span className="min-w-0"><span className="block truncate font-semibold">{x.type_travaux}</span><span className="block truncate text-gris-600">{x.adresse}</span></span>
                <span className="flex flex-wrap gap-2"><Etiquette ton={STATUTS_DEMANDE[x.statut].ton}>{STATUTS_DEMANDE[x.statut].label}</Etiquette></span>
              </button>
              <a href={telLien(x.telephone)} className="btn btn-nuit btn-petit" aria-label={`Appeler ${x.prenom} ${x.nom}`}><Phone className="size-5" aria-hidden /></a>
            </li>
          ))}
        </ul>
      ) : <Vide titre={db.demandes.length ? "Aucune demande ici" : "Pas encore de demande"} texte="Les demandes envoyées depuis le formulaire du site arrivent ici automatiquement." />}
      {d && <DetailDemande d={d} onFermer={() => { setOuverte(null); if (params.get("id")) router.replace("/pro/demandes"); }} />}
    </>
  );
}

function DetailDemande({ d, onFermer }: { d: Demande; onFermer: () => void }) {
  const { db, enregistrer, supprimer, demander } = usePro();
  const router = useRouter();
  const [occupe, setOccupe] = useState(false);
  const chiffres = (s: string) => s.replace(/\D/g, "").replace(/^33/, "0");
  const connu = db.clients.find((c) => c.id === d.client_id) ?? db.clients.find((c) => (d.email && c.email.toLowerCase() === d.email.toLowerCase()) || (chiffres(d.telephone).length >= 10 && chiffres(c.telephone) === chiffres(d.telephone)));
  const rattacher = async (statut: StatutDemande): Promise<Client | null> => {
    setOccupe(true);
    let c: Client | null = connu ?? null;
    if (!c) {
      c = await enregistrer("clients", clientVide({ nom: d.nom, prenom: d.prenom, telephone: d.telephone, email: d.email, ...decouperAdresse(d.adresse) }));
    }
    if (c) await enregistrer("demandes", { ...d, client_id: c.id, statut }, connu ? "Demande reliée au client." : "Client créé.");
    setOccupe(false);
    return c;
  };
  const infos: [string, string][] = [["Type de travaux", d.type_travaux], ["Adresse du chantier", d.adresse], ["Surface", d.surface], ["Budget", d.budget], ["Date souhaitée", d.date_souhaitee ? dateFr(d.date_souhaitee) : ""]];
  return (
    <Fenetre titre={`${d.prenom} ${d.nom}`} onFermer={onFermer}>
      <p className="mb-4 text-gris-600">Reçue le {dateLongue(d.created_at)}</p>
      <div className="mb-6 grid grid-cols-1 gap-2 sm:grid-cols-2"><a href={telLien(d.telephone)} className="btn btn-orange"><Phone className="size-5" aria-hidden />{d.telephone}</a><a href={`mailto:${d.email}?subject=${encodeURIComponent("Votre demande de devis")}`} className="btn btn-clair min-w-0"><Mail className="size-5 shrink-0" aria-hidden /><span className="truncate">{d.email}</span></a></div>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">{infos.filter(([, v]) => v).map(([t, v]) => <div key={t}><dt className="text-gris-600">{t}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
      <h3 className="mt-6 text-lg">Description</h3><p className="mt-1 whitespace-pre-line">{d.description}</p>
      {d.fichiers.length > 0 && <><h3 className="mt-6 text-lg">Photos et documents</h3><ul className="divide-y divide-gris-200">{d.fichiers.map((f) => <li key={f.path}><LigneFichier f={f} /></li>)}</ul></>}
      <Bloc className="mt-6 bg-gris-50">
        <Champ label="Statut de la demande"><Choix valeur={d.statut} onValeur={(v) => void enregistrer("demandes", { ...d, statut: v as StatutDemande }, "Statut modifié.")} options={Object.entries(STATUTS_DEMANDE).map(([v, x]) => [v, x.label] as const)} /></Champ>
        <div className="mt-4 grid gap-2">
          <button className="btn btn-nuit" disabled={occupe} onClick={async () => { const c = await rattacher("traitee"); if (c) router.push(`/pro/devis/nouveau?client=${c.id}&demande=${d.id}`); }}><FileText className="size-5" aria-hidden />Préparer le devis</button>
          {d.client_id && <Lien href={`/pro/messages?client=${d.client_id}`} className="btn btn-clair"><MessageCircle className="size-5" aria-hidden />Écrire un message</Lien>}
          {d.client_id && connu ? <Lien href={`/pro/clients/${connu.id}`} className="btn btn-clair">Voir la fiche client</Lien> : <button className="btn btn-clair" disabled={occupe} onClick={() => void rattacher("en_cours")}><UserPlus className="size-5" aria-hidden />{connu ? `Relier à ${connu.prenom} ${connu.nom}` : "Ajouter à mes clients"}</button>}
        </div>
      </Bloc>
      <button className="btn mt-4 text-[#96182a] hover:bg-[#fde4e6]" onClick={async () => { if (await demander({ titre: "Supprimer cette demande ?", texte: "Ses photos et documents seront aussi effacés.", oui: "Supprimer", danger: true }) && await supprimer("demandes", d.id, "Demande supprimée.")) { for (const f of d.fichiers) await magasin.effacerFichier("prive", f.path).catch(() => undefined); onFermer(); } }}><Trash2 className="size-5" aria-hidden />Supprimer</button>
    </Fenetre>
  );
}
