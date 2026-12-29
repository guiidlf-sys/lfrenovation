import type { StatutChantier, StatutDemande, StatutDevis, TypeEvenement, TypeFacture } from "./types";
import type { EtatFacture } from "./calculs";

export type Ton = "gris" | "bleu" | "ambre" | "vert" | "rouge" | "violet";
type Info = { label: string; ton: Ton };

export const STATUTS_DEVIS: Record<StatutDevis, Info> = {
  brouillon: { label: "Brouillon", ton: "gris" },
  envoye: { label: "Envoyé", ton: "bleu" },
  en_attente: { label: "En attente", ton: "ambre" },
  accepte: { label: "Accepté", ton: "vert" },
  refuse: { label: "Refusé", ton: "rouge" },
  expire: { label: "Expiré", ton: "violet" },
};
export const ETATS_FACTURE: Record<EtatFacture, Info> = {
  brouillon: { label: "Brouillon", ton: "gris" },
  a_payer: { label: "À payer", ton: "bleu" },
  partielle: { label: "Payée en partie", ton: "ambre" },
  en_retard: { label: "En retard", ton: "rouge" },
  payee: { label: "Payée", ton: "vert" },
  avoir: { label: "Avoir", ton: "violet" },
  annulee: { label: "Annulée", ton: "gris" },
};
export const TYPES_FACTURE: Record<TypeFacture, string> = {
  facture: "Facture",
  acompte: "Facture d'acompte",
  solde: "Facture de solde",
  avoir: "Avoir",
};
export const STATUTS_CHANTIER: Record<StatutChantier, Info> = {
  a_venir: { label: "À venir", ton: "bleu" },
  en_cours: { label: "En cours", ton: "ambre" },
  en_pause: { label: "En pause", ton: "gris" },
  termine: { label: "Terminé", ton: "vert" },
};
export const STATUTS_DEMANDE: Record<StatutDemande, Info> = {
  nouvelle: { label: "Nouvelle", ton: "ambre" },
  en_cours: { label: "En cours", ton: "bleu" },
  traitee: { label: "Traitée", ton: "vert" },
  archivee: { label: "Archivée", ton: "gris" },
};
export const TYPES_EVENEMENT: Record<TypeEvenement, { label: string; couleur: string }> = {
  rdv_client: { label: "Rendez-vous client", couleur: "#1d5fc4" },
  visite: { label: "Visite de chantier", couleur: "#0b7a75" },
  travaux: { label: "Travaux", couleur: "#c2470a" },
  echeance_devis: { label: "Échéance de devis", couleur: "#7a4bc2" },
  echeance_facture: { label: "Échéance de facture", couleur: "#c02637" },
  rappel: { label: "Rappel personnel", couleur: "#56637a" },
};
export const CATEGORIES_DOCUMENT = [
  "Devis signés",
  "Factures fournisseurs",
  "Plans",
  "Contrats",
  "Assurances et administratif",
  "Photos",
  "Autres",
];
export const MOYENS_PAIEMENT = ["Virement", "Chèque", "Carte bancaire", "Espèces", "Autre"];
export const UNITES = ["u", "m²", "ml", "m³", "h", "jour", "forfait", "lot"];
export const TAUX_TVA = [20, 10, 5.5, 0];
