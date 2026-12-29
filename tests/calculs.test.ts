import assert from "node:assert/strict";
import { test } from "node:test";
import { avancement, calculerTotaux, etatFacture, ligneHT, lignesAcompte, lignesAvoir, lignesSolde, resteAPayer, statutDevis } from "../lib/calculs";
import { csv } from "../lib/csv";
import type { Facture, LigneDocument, Paiement } from "../lib/types";

const l = (quantite: number, prix: number, tva: number): LigneDocument => ({ id: crypto.randomUUID(), type: "ligne", designation: "x", quantite, unite: "u", prix, tva });
const facture = (x: Partial<Facture>) => ({ id: "f", type: "facture", statut: "emise", numero: "F-1", date_echeance: "2026-06-30", total_ttc: 100, lignes: [], ...x }) as Facture;
const paye = (montant: number) => ({ id: "p", facture_id: "f", montant }) as Paiement;

test("les montants sont exacts au centime", () => {
  assert.equal(ligneHT(l(3, 0.1, 20)), 0.3);
  assert.equal(ligneHT(l(1.5, 33.33, 20)), 50);
  const t = calculerTotaux([l(12.5, 48.9, 10), l(1, 199.99, 20), l(2, 35.45, 5.5)]);
  assert.deepEqual([t.total_ht, t.total_tva, t.total_ttc], [882.14, 105.03, 987.17]);
  assert.deepEqual(t.parTaux.map((x) => x.taux), [20, 10, 5.5]);
});
test("les titres et les remises", () => {
  const titre: LigneDocument = { ...l(9, 9, 20), type: "titre" };
  assert.equal(calculerTotaux([titre, l(1, 100, 20), l(1, -10, 20)]).total_ttc, 108);
  assert.equal(calculerTotaux([]).total_ttc, 0);
});
test("acompte puis solde retombent sur le total du devis, au centime de TVA près", () => {
  for (let i = 0; i < 300; i++) {
    const lignes = [l(1 + i / 7, 13.37 + i, 10), l(2, 7.77 * i, 20), l(3.333, 19.99, 5.5)];
    const devis = { lignes, numero: "D-1" };
    const total = calculerTotaux(lignes);
    const acompte = facture({ lignes: lignesAcompte(devis, 30), numero: "F-1" });
    const a = calculerTotaux(acompte.lignes);
    const s = calculerTotaux(lignesSolde(devis, [acompte]));
    assert.equal(Math.round((a.total_ht + s.total_ht) * 100), Math.round(total.total_ht * 100));
    assert.ok(Math.abs(a.total_ttc + s.total_ttc - total.total_ttc) < 0.031);
  }
});
test("un avoir annule exactement la facture", () => {
  const f = facture({ lignes: [l(3.333, 19.99, 10), l(1, 0.05, 20)] });
  assert.equal(calculerTotaux(lignesAvoir(f)).total_ttc, -calculerTotaux(f.lignes).total_ttc);
});
test("les états suivent les dates et les paiements", () => {
  assert.equal(etatFacture(facture({}), [], "2026-06-30"), "a_payer");
  assert.equal(etatFacture(facture({}), [], "2026-07-01"), "en_retard");
  assert.equal(etatFacture(facture({}), [paye(40)], "2026-06-01"), "partielle");
  assert.equal(etatFacture(facture({}), [paye(100)], "2026-07-01"), "payee");
  assert.equal(resteAPayer(facture({ total_ttc: 0.3 }), [paye(0.1)]), 0.2);
  assert.equal(statutDevis({ statut: "envoye", date_validite: "2026-01-01" }, "2026-01-02"), "expire");
  assert.equal(statutDevis({ statut: "accepte", date_validite: "2026-01-01" }, "2026-01-02"), "accepte");
  assert.equal(avancement({ statut: "en_cours", taches: [{ id: "1", texte: "", fait: true }, { id: "2", texte: "", fait: false }, { id: "3", texte: "", fait: false }] }), 33);
});
test("le CSV s'ouvre dans Excel sans exécuter de formule", () => {
  assert.equal(csv(["A"], [["=1+1"], [1234.5], ['a;"b"']]), "\ufeffA\r\n'=1+1\r\n1234,5\r\n\"a;\"\"b\"\"\"");
});

test("salutation selon l'heure", async () => {
  const { salut } = await import("../lib/format");
  assert.deepEqual([3, 8, 11, 12, 17, 18, 23].map(salut), ["Bonsoir", "Bonjour", "Bonjour", "Bon après-midi", "Bon après-midi", "Bonsoir", "Bonsoir"]);
});

test("la messagerie affiche le prénom du dirigeant", async () => {
  const { interlocuteur } = await import("../lib/format");
  assert.equal(interlocuteur({ nom: "Entreprise", legal: { responsable: " Camille EXEMPLE" } }), "Camille");
  assert.equal(interlocuteur({ nom: "Entreprise", legal: { responsable: "" } }), "Entreprise");
});
