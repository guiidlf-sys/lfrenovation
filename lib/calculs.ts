import type { Devis, Facture, LigneDocument, Paiement, StatutDevis, Chantier } from "./types";
import { aujourdhui } from "./format";

/** Arrondi commercial (demi à l'écart de zéro), identique à round(numeric) de PostgreSQL. */
const arrondi = (n: number) => Math.sign(n) * Math.round(Math.abs(n) + 1e-9);

/** Montant HT d'une ligne en centimes. Quantité : 3 décimales maximum, prix : 2 décimales. */
export function ligneCentimes(l: Pick<LigneDocument, "type" | "quantite" | "prix">): number {
  if (l.type === "titre") return 0;
  const q = arrondi((Number(l.quantite) || 0) * 1000);
  const p = arrondi((Number(l.prix) || 0) * 100);
  return arrondi((q * p) / 1000);
}
export const ligneHT = (l: Pick<LigneDocument, "type" | "quantite" | "prix">) => ligneCentimes(l) / 100;

export type Totaux = {
  total_ht: number;
  total_tva: number;
  total_ttc: number;
  parTaux: { taux: number; base: number; montant: number }[];
};

/** Total HT, puis TVA calculée une seule fois par taux. La base SQL refait le même calcul. */
export function calculerTotaux(lignes: LigneDocument[]): Totaux {
  const bases = new Map<number, number>();
  for (const l of lignes) {
    if (l.type === "titre") continue;
    const t = Number(l.tva) || 0;
    bases.set(t, (bases.get(t) ?? 0) + ligneCentimes(l));
  }
  let ht = 0;
  let tva = 0;
  const parTaux = [...bases.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([taux, base]) => {
      const montant = arrondi((base * arrondi(taux * 100)) / 10000);
      ht += base;
      tva += montant;
      return { taux, base: base / 100, montant: montant / 100 };
    });
  return { total_ht: ht / 100, total_tva: tva / 100, total_ttc: (ht + tva) / 100, parTaux };
}

/** Un devis envoyé dont la date de validité est passée est affiché « Expiré ». */
export function statutDevis(d: Pick<Devis, "statut" | "date_validite">, jour = aujourdhui()): StatutDevis {
  if ((d.statut === "envoye" || d.statut === "en_attente") && d.date_validite && d.date_validite < jour)
    return "expire";
  return d.statut;
}

export type EtatFacture = "brouillon" | "a_payer" | "partielle" | "en_retard" | "payee" | "avoir" | "annulee";

export const totalPaye = (paiements: Paiement[], factureId: string) =>
  paiements.filter((p) => p.facture_id === factureId).reduce((s, p) => s + arrondi(p.montant * 100), 0) / 100;

export const resteAPayer = (f: Facture, paiements: Paiement[]) =>
  (arrondi(f.total_ttc * 100) - arrondi(totalPaye(paiements, f.id) * 100)) / 100;

export function etatFacture(f: Facture, paiements: Paiement[], jour = aujourdhui()): EtatFacture {
  if (f.statut === "brouillon") return "brouillon";
  if (f.statut === "annulee") return "annulee";
  if (f.type === "avoir") return "avoir";
  if (resteAPayer(f, paiements) <= 0) return "payee";
  if (f.date_echeance < jour) return "en_retard";
  return totalPaye(paiements, f.id) > 0 ? "partielle" : "a_payer";
}

/** Une facture encore due : ni brouillon, ni annulée, ni avoir, ni soldée. */
export const estDue = (f: Facture, paiements: Paiement[]) =>
  ["a_payer", "partielle", "en_retard"].includes(etatFacture(f, paiements));

const id = () => crypto.randomUUID();

/** Lignes d'une facture d'acompte : une par taux de TVA, au prorata du devis. */
export function lignesAcompte(devis: Pick<Devis, "lignes" | "numero">, pourcent: number): LigneDocument[] {
  return calculerTotaux(devis.lignes)
    .parTaux.filter((t) => t.base !== 0)
    .map((t) => ({
      id: id(),
      type: "ligne",
      designation: `Acompte de ${String(pourcent).replace(".", ",")} % sur devis ${devis.numero ?? ""}`.trim(),
      quantite: 1,
      unite: "forfait",
      prix: arrondi(t.base * pourcent) / 100,
      tva: t.taux,
    }));
}

/** Lignes de la facture finale : tout le devis, moins les acomptes déjà facturés. */
export function lignesSolde(devis: Pick<Devis, "lignes">, acomptes: Facture[]): LigneDocument[] {
  const lignes = devis.lignes.map((l) => ({ ...l, id: id() }));
  if (!acomptes.length) return lignes;
  lignes.push({ id: id(), type: "titre", designation: "Acomptes déjà facturés", quantite: 0, unite: "", prix: 0, tva: 0 });
  for (const a of acomptes)
    for (const t of calculerTotaux(a.lignes).parTaux)
      lignes.push({
        id: id(),
        type: "ligne",
        designation: `Déduction de la facture d'acompte ${a.numero}`,
        quantite: 1,
        unite: "forfait",
        prix: -t.base,
        tva: t.taux,
      });
  return lignes;
}

export const lignesAvoir = (f: Facture): LigneDocument[] =>
  f.lignes.map((l) => ({ ...l, id: id(), quantite: l.type === "titre" ? 0 : -l.quantite }));

/** Avancement d'un chantier, déduit de sa liste de tâches. */
export function avancement(c: Pick<Chantier, "taches" | "statut">): number {
  if (c.statut === "termine") return 100;
  if (!c.taches.length) return 0;
  return Math.round((c.taches.filter((t) => t.fait).length / c.taches.length) * 100);
}
