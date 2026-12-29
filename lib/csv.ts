import type { Client, Devis, Facture, Paiement } from "./types";
import { calculerTotaux, etatFacture, resteAPayer, statutDevis, totalPaye } from "./calculs";
import { ETATS_FACTURE, STATUTS_DEVIS, TYPES_FACTURE } from "./libelles";
import { dateFr, nomClient } from "./format";

type Cellule = string | number | null | undefined;
/** CSV lisible directement par Excel en français : point-virgule, virgule décimale, accents. */
export function csv(entetes: string[], lignes: Cellule[][]) {
  const c = (v: Cellule) => {
    if (typeof v === "number") return String(v).replace(".", ",");
    let s = v ?? "";
    // Empêche Excel d'exécuter un texte saisi par un tiers comme une formule.
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\ufeff" + [entetes, ...lignes].map((l) => l.map(c).join(";")).join("\r\n");
}
export const blobCsv = (s: string) => new Blob([s], { type: "text/csv;charset=utf-8" });

const taux = (lignes: Facture["lignes"], t: number) => calculerTotaux(lignes).parTaux.find((x) => x.taux === t);
const client = (clients: Client[], id: string | null) => clients.find((c) => c.id === id);

export const csvFactures = (factures: Facture[], paiements: Paiement[], clients: Client[]) =>
  csv(
    ["Numéro", "Type", "Date", "Échéance", "Client", "Objet", "État", "HT", "Base 20 %", "TVA 20 %", "Base 10 %", "TVA 10 %", "Base 5,5 %", "TVA 5,5 %", "TVA totale", "TTC", "Encaissé", "Reste dû"],
    factures.map((f) => [
      f.numero ?? "Brouillon", TYPES_FACTURE[f.type], dateFr(f.date_emission), dateFr(f.date_echeance), nomClient(f.client_fige ?? client(clients, f.client_id)), f.objet,
      ETATS_FACTURE[etatFacture(f, paiements)].label, f.total_ht, ...[20, 10, 5.5].flatMap((t) => [taux(f.lignes, t)?.base ?? 0, taux(f.lignes, t)?.montant ?? 0]),
      f.total_tva, f.total_ttc, totalPaye(paiements, f.id), f.statut === "emise" && f.type !== "avoir" ? resteAPayer(f, paiements) : 0,
    ]),
  );
export const csvDevis = (devis: Devis[], clients: Client[]) =>
  csv(
    ["Numéro", "Date", "Validité", "Client", "Objet", "Statut", "HT", "TVA", "TTC"],
    devis.map((d) => [d.numero, dateFr(d.date_emission), dateFr(d.date_validite), nomClient(client(clients, d.client_id)), d.objet, STATUTS_DEVIS[statutDevis(d)].label, d.total_ht, d.total_tva, d.total_ttc]),
  );
export const csvPaiements = (paiements: Paiement[], factures: Facture[], clients: Client[]) =>
  csv(
    ["Date", "Facture", "Client", "Montant", "Moyen", "Note"],
    [...paiements].sort((a, b) => a.date.localeCompare(b.date)).map((p) => {
      const f = factures.find((x) => x.id === p.facture_id);
      return [dateFr(p.date), f?.numero, nomClient(f?.client_fige ?? client(clients, f?.client_id ?? null)), p.montant, p.moyen, p.note];
    }),
  );
export const csvClients = (clients: Client[]) =>
  csv(
    ["Nom", "Prénom", "Société", "Téléphone", "E-mail", "Adresse", "Code postal", "Ville", "Notes"],
    clients.map((c) => [c.nom, c.prenom, c.societe, c.telephone, c.email, c.adresse, c.code_postal, c.ville, c.notes]),
  );
