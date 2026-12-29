import { PANS } from "@/components/ui/logo";
import type { Client, ClientFige, Devis, Facture, Paiement } from "./types";
import type { Parametres } from "./store";
import { calculerTotaux, ligneHT, resteAPayer, totalPaye } from "./calculs";
import { dateFr, euros, nombre } from "./format";
import { TYPES_FACTURE } from "./libelles";

type Entree =
  | { genre: "devis"; doc: Devis }
  | { genre: "facture"; doc: Facture; paiements: Paiement[]; origine?: Facture };

const NUIT: [number, number, number] = [12, 29, 56];
const ORANGE: [number, number, number] = [201, 79, 13];
const GRIS: [number, number, number] = [80, 92, 110];
const M = 16; // marge en mm
const BAS = 297 - 24;

/** Les polices PDF standard ne connaissent pas les espaces fines ni certains signes. */
const net = (s: string) =>
  s.replace(/[\u202f\u00a0\u2009]/g, " ").replace(/\u2212/g, "-").replace(/[^\x20-\x7e\n\u00a1-\u00ff€–—‘’“”•…œŒŠšŽžŸ]/g, "");
const eur = (n: number) => net(euros(n));

async function imageLogo(b: Blob) {
  const img = await createImageBitmap(b);
  const c = document.createElement("canvas");
  const k = Math.min(1, 600 / Math.max(img.width, img.height));
  c.width = img.width * k;
  c.height = img.height * k;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return { url: c.toDataURL("image/png"), ratio: c.width / c.height };
}

export async function creerPdf(e: Entree, client: Client | ClientFige | null | undefined, { site, facturation }: Parametres, logo?: Blob | null): Promise<Blob> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const d = e.doc;
  const devis = e.genre === "devis" ? e.doc : null;
  const fact = e.genre === "facture" ? e.doc : null;
  const titre = devis ? "Devis" : TYPES_FACTURE[fact!.type];
  const numero = d.numero ?? "Brouillon";
  // Un document qui contient déjà de la TVA continue de la montrer : ses totaux doivent rester justes.
  const regime = d.lignes.some((l) => l.tva > 0) ? "normal" : facturation.regime_tva;
  const franchise = regime === "franchise";
  const sansTva = regime !== "normal";
  pdf.setProperties({ title: net(`${titre} ${numero}`), author: net(site.nom), subject: net(d.objet) });

  const police = (taille: number, gras = false, couleur = NUIT) => {
    pdf.setFont("helvetica", gras ? "bold" : "normal").setFontSize(taille).setTextColor(...couleur);
  };
  const bloc = (texte: string, x: number, y: number, largeur: number, h = 4.3) => {
    const l = pdf.splitTextToSize(net(texte), largeur) as string[];
    pdf.text(l, x, y, { lineHeightFactor: 1.25 });
    return y + l.length * h;
  };

  // En-tête : logo et entreprise à gauche, titre à droite
  const image = logo ? await imageLogo(logo).catch(() => null) : null;
  if (image) {
    const h = Math.min(20, 55 / image.ratio);
    pdf.addImage(image.url, "PNG", M, 13, h * image.ratio, h);
  } else {
    const k = 0.21;
    for (const [points, couleur] of PANS) {
      const pts = points.split(" ").map((c) => c.split(",").map((n) => Number(n) * k));
      const cotes = pts.slice(1).map(([x, y], i) => [x - pts[i][0], y - pts[i][1]]);
      pdf.setFillColor(couleur).lines(cotes, M + pts[0][0], 12 + pts[0][1], [1, 1], "F", true);
    }
    police(17, true);
    pdf.text(net(site.nom), M, 30.5);
  }
  let y = 39;
  police(9, false, GRIS);
  for (const t of [site.adresse, `${site.code_postal} ${site.ville}`, `Tél. ${site.telephone}`, site.email, site.legal.siret && `SIRET ${site.legal.siret}`])
    if (t) { pdf.text(net(t), M, y); y += 4.4; }

  police(titre.length > 12 ? 19 : 25, true);
  pdf.text(net(titre), 210 - M, 22, { align: "right" });
  police(11, true, ORANGE);
  pdf.text(net(d.numero ? `N° ${numero}` : "Brouillon, sans valeur"), 210 - M, 29, { align: "right" });
  police(9.5, false, GRIS);
  const infos = [`Date : ${dateFr(d.date_emission)}`];
  if (devis?.date_validite) infos.push(`Valable jusqu'au ${dateFr(devis.date_validite)}`);
  if (devis?.date_travaux) infos.push(`Début des travaux prévu : ${dateFr(devis.date_travaux)}`);
  if (devis?.duree_travaux) infos.push(`Durée estimée : ${devis.duree_travaux}`);
  if (fact && fact.type !== "avoir") infos.push(`Échéance : ${dateFr(fact.date_echeance)}`);
  if (fact?.date_prestation) infos.push(`Date des travaux : ${dateFr(fact.date_prestation)}`);
  if (e.genre === "facture" && e.origine) infos.push(`Annule la facture ${e.origine.numero} du ${dateFr(e.origine.date_emission)}`);
  infos.forEach((t, i) => pdf.text(net(t), 210 - M, 36 + i * 4.6, { align: "right" }));

  // Client
  y = Math.max(y + 4, 36 + infos.length * 4.6 + 4);
  pdf.setFillColor(245, 246, 248);
  const c = client;
  const lignesClient = c
    ? [c.societe, `${c.prenom} ${c.nom}`.trim(), c.adresse, `${c.code_postal} ${c.ville}`.trim(), c.siret && `SIRET ${c.siret}`].filter(Boolean) as string[]
    : ["Client à préciser"];
  const hBloc = Math.max(24, 11 + lignesClient.length * 4.8);
  pdf.rect(M, y, 210 - 2 * M, hBloc, "F");
  police(8.5, true, GRIS);
  pdf.text("Client", 110, y + 6);
  pdf.text(net("Objet et chantier"), M + 5, y + 6);
  police(10.5, true);
  pdf.text(net(lignesClient[0]), 110, y + 11.5);
  police(10);
  pdf.text(lignesClient.slice(1).map(net), 110, y + 16.3, { lineHeightFactor: 1.3 });
  police(10.5, true);
  const yo = bloc(d.objet || "Travaux", M + 5, y + 11.5, 82, 4.8);
  police(9.5, false, GRIS);
  if (d.adresse_chantier) bloc(d.adresse_chantier, M + 5, yo + 0.4, 82);
  y += hBloc + 7;

  // Lignes
  autoTable(pdf, {
    startY: y,
    margin: { left: M, right: M, top: 20, bottom: 26 },
    head: [["Désignation", "Qté", "Unité", "Prix HT", ...(sansTva ? [] : ["TVA"]), "Total HT"]],
    body: d.lignes.map((l) =>
      l.type === "titre"
        ? [{ content: net(l.designation), colSpan: sansTva ? 5 : 6, styles: { fontStyle: "bold" as const, fillColor: [236, 239, 243] as [number, number, number] } }]
        : [net(l.designation), nombre(l.quantite).replace(/\s/g, " "), l.unite, eur(l.prix), ...(sansTva ? [] : [`${String(l.tva).replace(".", ",")} %`]), eur(ligneHT(l))]),
    styles: { font: "helvetica", fontSize: 9.5, textColor: NUIT, cellPadding: { vertical: 2.3, horizontal: 2 }, lineColor: [220, 225, 232], lineWidth: { bottom: 0.2 } },
    headStyles: { fillColor: NUIT, textColor: 255, fontStyle: "bold", lineWidth: 0 },
    columnStyles: { 1: { halign: "right", cellWidth: 16 }, 2: { cellWidth: 17 }, 3: { halign: "right", cellWidth: 27 }, ...(sansTva ? { 4: { halign: "right", cellWidth: 28 } } : { 4: { halign: "right", cellWidth: 15 }, 5: { halign: "right", cellWidth: 27 } }) },
    didParseCell: (x) => { if (x.section === "head" && x.column.index && x.column.index !== 2) x.cell.styles.halign = "right"; },
    theme: "plain",
    rowPageBreak: "avoid",
  });
  y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  const place = (h: number) => { if (y + h > BAS) { pdf.addPage(); y = 20; } };

  // Totaux
  const t = calculerTotaux(d.lignes);
  const tot: [string, string, boolean?][] = [["Total HT", eur(t.total_ht)]];
  if (!sansTva) for (const x of t.parTaux) tot.push([`TVA ${String(x.taux).replace(".", ",")} % sur ${eur(x.base)}`, eur(x.montant)]);
  tot.push([regime === "attente" ? "Total hors taxes" : franchise ? "Total à payer" : "Total TTC", eur(t.total_ttc), true]);
  if (e.genre === "facture" && e.doc.type !== "avoir") {
    const paye = totalPaye(e.paiements, e.doc.id);
    if (paye) tot.push(["Déjà réglé", eur(-paye)], ["Reste à payer", eur(resteAPayer(e.doc, e.paiements)), true]);
  }
  place(tot.length * 7 + 8);
  for (const [a, b, fort] of tot) {
    if (fort) y += 1.6;
    if (fort) { pdf.setFillColor(...NUIT); pdf.rect(112, y - 4.8, 210 - M - 112, 7.4, "F"); }
    police(fort ? 11 : 10, fort, fort ? [255, 255, 255] : NUIT);
    pdf.text(net(a), 115, y + 0.2);
    pdf.text(b, 210 - M - 3, y + 0.2, { align: "right" });
    y += fort ? 8.2 : 6;
  }
  y += 3;

  // Notes et mentions
  const para = (tt: string, texte: string) => {
    if (!texte.trim()) return;
    const l = pdf.setFontSize(9).splitTextToSize(net(texte), 210 - 2 * M) as string[];
    place(Math.min(l.length * 4 + 6, 60));
    police(9.5, true);
    pdf.text(net(tt), M, y);
    y += 4.6;
    police(9, false, GRIS);
    for (const x of l) { place(4); pdf.text(x, M, y); y += 4; }
    y += 3;
  };
  const reduit = !sansTva && d.lignes.some((l) => l.type === "ligne" && l.tva > 0 && l.tva < 20);
  const L = site.legal;
  para("Notes", d.notes);
  para("Conditions", d.conditions);
  if (franchise) para("TVA", "TVA non applicable, article 293 B du Code général des impôts.");
  if (regime === "attente") para("TVA", "Montants hors taxes. Régime de TVA à préciser avant signature.");
  if (reduit && fact?.type !== "avoir") para("TVA à taux réduit", facturation.mention_tva_reduite);
  if (devis) para("Gestion des déchets", facturation.gestion_dechets);
  if (fact && fact.type !== "avoir") {
    para("Retard de paiement", facturation.penalites);
    if (facturation.iban) para("Règlement par virement", `IBAN ${facturation.iban}${facturation.bic ? `   BIC ${facturation.bic}` : ""}\nRéférence à indiquer : ${numero}`);
  }
  para("Assurance professionnelle", L.assureur ? `${L.assureur}${L.assurance_police ? `, contrat n° ${L.assurance_police}` : ""}${L.assurance_zone ? `. Couverture géographique : ${L.assurance_zone}` : ""}.` : "");
  if (L.mediateur && client && "type" in client && client.type === "particulier") para("Médiateur de la consommation", L.mediateur);

  if (devis) {
    place(36);
    pdf.setDrawColor(...NUIT).setLineWidth(0.3).rect(112, y, 210 - M - 112, 32);
    police(9.5, true);
    pdf.text("Bon pour accord", 115, y + 6);
    police(8.5, false, GRIS);
    pdf.text(["Date, signature et mention manuscrite", net("« Bon pour accord »")], 115, y + 11);
  }

  // Pied de page légal sur chaque page
  const pied = [
    [site.nom, L.forme_juridique, L.capital && `capital ${L.capital}`].filter(Boolean).join(", "),
    [L.siret && `SIRET ${L.siret}`, L.immatriculation, L.tva_intra && `TVA ${L.tva_intra}`].filter(Boolean).join(" – "),
  ].filter(Boolean);
  const n = pdf.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i);
    pdf.setDrawColor(...ORANGE).setLineWidth(0.5).line(M, 280, 210 - M, 280);
    police(8, false, GRIS);
    pdf.text(pied.map(net), M, 285, { lineHeightFactor: 1.35 });
    pdf.text(`${numero === "Brouillon" ? "" : net(numero) + " – "}page ${i}/${n}`, 210 - M, 285, { align: "right" });
  }
  return pdf.output("blob");
}

export const nomPdf = (e: Entree) => `${e.genre === "devis" ? "Devis" : e.doc.type === "avoir" ? "Avoir" : "Facture"}-${e.doc.numero ?? "brouillon"}.pdf`;
