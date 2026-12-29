"use client";
import type { Client, Devis, Facture, LigneDocument } from "@/lib/types";
import { calculerTotaux, lignesAcompte, lignesAvoir, lignesSolde } from "@/lib/calculs";
import { ajouterJours, aujourdhui, euros, nomClient } from "@/lib/format";
import { creerPdf, nomPdf } from "@/lib/pdf";
import { magasin } from "@/lib/store";
import { partager, telecharger } from "@/lib/telecharger";
import { usePro } from "./donnees";

export const ligneVide = (tva: number, type: LigneDocument["type"] = "ligne"): LigneDocument => ({ id: crypto.randomUUID(), type, designation: "", quantite: type === "titre" ? 0 : 1, unite: type === "titre" ? "" : "u", prix: 0, tva: type === "titre" ? 0 : tva });
export const clientVide = (plus: Partial<Client> = {}): Client => ({ id: crypto.randomUUID(), type: "particulier", nom: "", prenom: "", societe: "", siret: "", telephone: "", email: "", adresse: "", code_postal: "", ville: "", notes: "", created_at: new Date().toISOString(), ...plus });
export const adresseClient = (c?: Client | null) => (c ? [c.adresse, `${c.code_postal} ${c.ville}`.trim()].filter(Boolean).join(", ") : "");

/** Actions communes aux devis et aux factures. */
export function useActions() {
  const pro = usePro();
  const { db, parametres, essayer, enregistrer } = pro;
  const { facturation: reg } = parametres;
  const client = (id: string | null) => db.clients.find((c) => c.id === id) ?? null;

  const pdf = async (x: { genre: "devis"; doc: Devis; vierge?: boolean } | { genre: "facture"; doc: Facture }) => {
    const e = x.genre === "devis" ? x : { ...x, paiements: db.paiements, origine: db.factures.find((f) => f.id === x.doc.avoir_de) };
    const c = (x.genre === "facture" && x.doc.client_fige) || client(x.doc.client_id);
    const logo = parametres.site.logo ? await magasin.lireFichier("public", parametres.site.logo).catch(() => null) : null;
    return { blob: await creerPdf(e, c, parametres, logo), nom: nomPdf(e), client: c };
  };

  return {
    client,
    async telechargerPdf(x: Parameters<typeof pdf>[0]) {
      await essayer(async () => {
        if (x.genre === "devis" && x.doc.fichier) return telecharger(await magasin.lireFichier("prive", x.doc.fichier.path), x.doc.fichier.nom);
        const p = await pdf(x);
        await telecharger(p.blob, p.nom);
      });
    },
    /** Partage le PDF depuis le téléphone ; sur ordinateur, télécharge puis ouvre un e-mail prérempli. */
    async envoyer(x: Parameters<typeof pdf>[0], relance = false) {
      return essayer(async () => {
        const c = (x.genre === "facture" && x.doc.client_fige) || client(x.doc.client_id);
        const p = x.genre === "devis" && x.doc.fichier ? { blob: await magasin.lireFichier("prive", x.doc.fichier.path), nom: x.doc.fichier.nom } : await pdf(x);
        const quoi = x.genre === "devis" ? `votre devis ${x.doc.numero ?? ""}` : `votre facture ${x.doc.numero ?? ""}`;
        const corps = relance
          ? `Bonjour,\n\nSauf erreur de notre part, ${quoi} d'un montant de ${euros(x.doc.total_ttc)} n'est pas encore entièrement réglée. Vous la trouverez à nouveau ci-jointe.\n\nSi votre paiement est déjà parti, merci de ne pas tenir compte de ce message.\n\nCordialement,\n${parametres.site.nom}\n${parametres.site.telephone}`
          : `Bonjour,\n\nVous trouverez ci-joint ${quoi} pour : ${x.doc.objet}.\nJe reste à votre disposition pour toute question.\n\nCordialement,\n${parametres.site.nom}\n${parametres.site.telephone}`;
        const sujet = relance ? `Rappel : facture ${x.doc.numero}` : `${x.genre === "devis" ? "Devis" : "Facture"} ${x.doc.numero ?? ""} – ${parametres.site.nom}`;
        if (matchMedia("(pointer: coarse)").matches && (await partager(p.blob, p.nom, corps))) return true;
        await telecharger(p.blob, p.nom);
        const a = document.createElement("a");
        a.href = `mailto:${c?.email ?? ""}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
        a.click();
        pro.dire("PDF prêt. Joignez-le à l'e-mail qui vient de s'ouvrir.");
        return true;
      });
    },
    nouveauDevis: (plus: Partial<Devis> = {}): Devis => ({
      id: crypto.randomUUID(), numero: null, source: "cree", fichier: null, client_id: null, chantier_id: null, objet: "", adresse_chantier: "", date_emission: aujourdhui(),
      date_validite: ajouterJours(aujourdhui(), reg.validite_devis_jours), date_travaux: null, duree_travaux: "", date_reponse: null, statut: "brouillon", lignes: [ligneVide(reg.regime_tva === "normal" ? reg.tva_defaut : 0)],
      total_ht: 0, total_tva: 0, total_ttc: 0, notes: "", conditions: reg.conditions_devis, created_at: new Date().toISOString(), ...plus }),
    nouvelleFacture: (plus: Partial<Facture> = {}): Facture => ({
      id: crypto.randomUUID(), numero: null, type: "facture", client_id: null, devis_id: null, chantier_id: null, avoir_de: null, objet: "", adresse_chantier: "", date_emission: aujourdhui(), date_echeance: ajouterJours(aujourdhui(), reg.echeance_jours),
      date_prestation: null, statut: "brouillon", lignes: [ligneVide(reg.regime_tva === "normal" ? reg.tva_defaut : 0)], total_ht: 0, total_tva: 0, total_ttc: 0, notes: "", conditions: reg.conditions_facture, client_fige: null, derniere_relance: null, created_at: new Date().toISOString(), ...plus }),
    async dupliquerDevis(d: Devis) {
      return essayer(async () => {
        const numero = await magasin.numeroDevis(aujourdhui());
        return enregistrer("devis", { ...d, id: crypto.randomUUID(), numero, source: "cree", fichier: null, statut: "brouillon", date_emission: aujourdhui(), date_validite: ajouterJours(aujourdhui(), reg.validite_devis_jours), date_reponse: null, chantier_id: null, lignes: d.lignes.map((l) => ({ ...l, id: crypto.randomUUID() })), created_at: new Date().toISOString() }, `Copie créée : devis ${numero}.`);
      });
    },
    /** Factures déjà faites pour un devis (sans les avoirs ni les factures annulées). */
    facturesDe: (d: Devis) => db.factures.filter((f) => f.devis_id === d.id && f.type !== "avoir" && f.statut !== "annulee"),
    async facturerDevis(d: Devis, type: "facture" | "acompte", pourcent = 100) {
      const liees = db.factures.filter((f) => f.devis_id === d.id && f.type !== "avoir" && f.statut !== "annulee");
      const acomptes = liees.filter((f) => f.type === "acompte");
      if (type === "facture" && acomptes.some((f) => f.statut === "brouillon")) return pro.dire("Un acompte est encore en brouillon : émettez-le ou supprimez-le d'abord.", true), null;
      if (liees.some((f) => f.type === "facture" || f.type === "solde")) return pro.dire("Ce devis a déjà une facture finale.", true), null;
      const lignes = type === "acompte" ? lignesAcompte(d, pourcent) : lignesSolde(d, acomptes);
      if (type === "acompte" && acomptes.reduce((s, f) => s + f.total_ttc, 0) + calculerTotaux(lignes).total_ttc > d.total_ttc) return pro.dire("Le total des acomptes dépasserait le montant du devis.", true), null;
      return enregistrer("factures", this.nouvelleFacture({ type: type === "acompte" ? "acompte" : acomptes.length ? "solde" : "facture", client_id: d.client_id, devis_id: d.id, chantier_id: d.chantier_id, objet: d.objet, adresse_chantier: d.adresse_chantier, lignes, notes: d.numero ? `Selon devis ${d.numero} du ${d.date_emission.split("-").reverse().join("/")}.` : "" }), "Brouillon de facture créé. Vérifiez-le, puis émettez-le.");
    },
    async creerAvoir(f: Facture) {
      return enregistrer("factures", this.nouvelleFacture({ type: "avoir", avoir_de: f.id, client_id: f.client_id, devis_id: f.devis_id, chantier_id: f.chantier_id, objet: `Annulation de la facture ${f.numero}`, adresse_chantier: f.adresse_chantier, lignes: lignesAvoir(f), date_echeance: aujourdhui(), conditions: "" }), "Brouillon d'avoir créé.");
    },
    nom: (id: string | null) => nomClient(client(id)),
  };
}
