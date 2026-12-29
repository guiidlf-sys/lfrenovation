import { PANS } from "@/components/ui/logo";
import type { Client, ClientFige, Devis, Facture, Paiement } from "./types";
import type { Parametres } from "./store";
import { calculerTotaux, ligneHT, resteAPayer, totalPaye } from "./calculs";
import { dateFr, euros, nombre } from "./format";
import { TYPES_FACTURE } from "./libelles";

type Entree =
  | { genre: "devis"; doc: Devis; /** Modèle à remplir à la main : intitulés et numéros, le reste en blanc. */ vierge?: boolean }
  | { genre: "facture"; doc: Facture; paiements: Paiement[]; origine?: Facture };

const NOIR: [number, number, number] = [0, 0, 0];
const FOND: [number, number, number] = [191, 191, 191];
const ARDOISE: [number, number, number] = [29, 35, 46];
const GRIS: [number, number, number] = [70, 70, 70];
const M = 14; // marge en mm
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
  const vierge = e.genre === "devis" && !!e.vierge;
  const brouillon = !!devis && !d.numero;
  // Un document qui contient déjà de la TVA continue de la montrer : ses totaux doivent rester justes.
  const regime = d.lignes.some((l) => l.tva > 0) ? "normal" : facturation.regime_tva;
  const franchise = regime === "franchise";
  const sansTva = regime !== "normal";
  pdf.setProperties({ title: net(`${titre} ${numero}`), author: net(site.nom), subject: net(d.objet) });

  const police = (taille: number, gras = false, couleur = NOIR) => {
    pdf.setFont("helvetica", gras ? "bold" : "normal").setFontSize(taille).setTextColor(...couleur);
  };
  const bloc = (texte: string, x: number, y: number, largeur: number, h = 4.3) => {
    const l = pdf.splitTextToSize(net(texte), largeur) as string[];
    pdf.text(l, x, y, { lineHeightFactor: 1.25 });
    return y + l.length * h;
  };

  // Modèle maison : logo et entreprise à gauche, document et client à droite, puis un tableau encadré.
  const D = 210 - M; // bord droit
  const XC = 108; // colonne du client
  const cadre = (x: number, yy: number, l: number, h: number) => pdf.setFillColor(...FOND).rect(x, yy, l, h, "F");
  const image = logo ? await imageLogo(logo).catch(() => null) : null;
  if (image) {
    const h = Math.min(20, 78 / image.ratio);
    pdf.addImage(image.url, "PNG", M, 12, h * image.ratio, h);
  } else {
    pdf.setFillColor(...ARDOISE).rect(M, 12, 78, 20, "F");
    const k = 0.355;
    for (const [points, couleur] of PANS) {
      const pts = points.split(" ").map((c) => c.split(",").map((n) => Number(n) * k));
      const cotes = pts.slice(1).map(([x, y], i) => [x - pts[i][0], y - pts[i][1]]);
      pdf.setFillColor(couleur).lines(cotes, M + 7.6 + pts[0][0], 13.3 + pts[0][1], [1, 1], "F", true);
    }
  }
  const L = site.legal;
  police(21, true);
  pdf.text(net(site.nom.toUpperCase()), M, 41);
  let y = 47;
  for (const [t, taille] of [[L.forme_juridique, 9], [site.adresse.toUpperCase(), 10.5], [`${site.code_postal} ${site.ville}`.trim().toUpperCase(), 10.5], [site.slogan.toUpperCase(), 9], [site.telephone && `Tél. : ${site.telephone}`, 10.5], [site.email, 10.5], [L.siret && `SIRET : N° ${L.siret}`, 10.5]] as [string, number][]) {
    if (!t) continue;
    police(taille);
    y = bloc(t, M, y, XC - M - 4, 4.9);
  }

  cadre(XC, 12, D - XC, 11);
  police(14, true);
  pdf.text(net(vierge ? "DEVIS :" : d.numero ? `${titre.toUpperCase()} : ${numero}` : `${titre.toUpperCase()} (BROUILLON)`), vierge ? XC + 14 : (XC + D) / 2, 19.2, { align: vierge ? "left" : "center", maxWidth: D - XC - 4 });
  let yc = 31;
  const c = client;
  police(12.5, true);
  yc = bloc(`CLIENT : ${c ? [c.societe, `${c.prenom} ${c.nom}`.trim()].filter(Boolean).join(", ") : ""}`, XC, yc, D - XC, 5.6);
  police(11);
  const lieu = c ? [c.adresse, `${c.code_postal} ${c.ville}`.trim()].filter(Boolean).join("\n") : "";
  // Sur un brouillon, les intitulés restent affichés avec la place de les compléter.
  if (lieu || brouillon) yc = bloc(`ADRESSE : ${lieu}`, XC, yc + 0.6, D - XC, 5) + (lieu ? 0 : 6);
  if (c?.siret) yc = bloc(`SIRET : ${c.siret}`, XC, yc, D - XC, 5);
  police(10);
  if (d.objet || brouillon) yc = bloc(`OBJET : ${d.objet}`, XC, yc + 2, D - XC, 4.6) + (d.objet ? 0 : 6);
  if (d.adresse_chantier ? d.adresse_chantier !== lieu.replace("\n", ", ") : brouillon) yc = bloc(`ADRESSE DU CHANTIER : ${d.adresse_chantier}`, XC, yc, D - XC - 3, 4.6);

  const infos = vierge ? [`DATE :${" ".repeat(50)}Valable jusqu'au :`] : [`DATE : ${dateFr(d.date_emission)}`];
  if (!vierge && devis?.date_validite) infos.push(`Valable jusqu'au ${dateFr(devis.date_validite)}`);
  if (devis?.date_travaux) infos.push(`Début des travaux : ${dateFr(devis.date_travaux)}`);
  if (devis?.duree_travaux) infos.push(`Durée : ${devis.duree_travaux}`);
  if (fact && fact.type !== "avoir") infos.push(`Échéance : ${dateFr(fact.date_echeance)}`);
  if (fact?.date_prestation) infos.push(`Travaux du ${dateFr(fact.date_prestation)}`);
  if (e.genre === "facture" && e.origine) infos.push(`Annule la facture ${e.origine.numero} du ${dateFr(e.origine.date_emission)}`);
  y = Math.max(y, yc) + 1;
  police(9.5);
  const dates = pdf.splitTextToSize(net(infos.join("     ")), D - M - 5) as string[];
  cadre(M, y, D - M, 3.6 + dates.length * 4.4);
  pdf.text(dates, M + 2.5, y + 5, { lineHeightFactor: 1.3 });
  y += 3.6 + dates.length * 4.4 + 5;

  // Lignes. La quantité s'écrit avec le prix unitaire, pour garder les quatre colonnes du modèle.
  const LARGEURS = [21, 0, 36, 36];
  LARGEURS[1] = D - M - 93;
  const unitaire = (l: (typeof d.lignes)[number]) => (l.quantite === 1 ? eur(l.prix) : `${nombre(l.quantite).replace(/\s/g, " ")} ${l.unite} x${eur(l.prix).length + l.unite.length > 12 ? "\n" : " "}${eur(l.prix)}`);
  // Une ligne pas encore remplie garde son numéro, sans « 0,00 € ».
  const aRemplir = (l: (typeof d.lignes)[number]) => l.type === "ligne" && !l.designation.trim() && !l.prix;
  let n1 = 0;
  const depart = y;
  autoTable(pdf, {
    startY: y,
    margin: { left: M, right: M, top: 20, bottom: 26 },
    head: [["NUMÉRO", "DESCRIPTION", "PRIX UNITAIRE", sansTva && regime !== "attente" ? "TOTAL HT/TTC" : "TOTAL HT"]],
    body: d.lignes.map((l) =>
      l.type === "titre"
        ? ["", { content: net(l.designation), styles: { fontStyle: "bold" as const } }, "", ""]
        : aRemplir(l) ? [String(++n1), "", "", ""]
        : [String(++n1), net(l.designation) + (sansTva ? "" : `\nTVA ${String(l.tva).replace(".", ",")} %`), net(unitaire(l)), eur(ligneHT(l))]),
    styles: { font: "helvetica", fontSize: 10, textColor: NOIR, cellPadding: { vertical: vierge ? 1.8 : 2.4, horizontal: 2 }, lineColor: NOIR, lineWidth: 0.2, valign: "middle", minCellHeight: vierge ? 8.2 : 0 },
    headStyles: { fillColor: FOND, textColor: NOIR, fontStyle: "bold", halign: "center", lineWidth: 0.5, minCellHeight: 10 },
    columnStyles: { 0: { halign: "center", cellWidth: LARGEURS[0] }, 1: { cellWidth: LARGEURS[1] }, 2: { halign: "right", cellWidth: LARGEURS[2] }, 3: { halign: "right", cellWidth: LARGEURS[3] } },
    theme: "grid",
    rowPageBreak: "avoid",
    didDrawPage: (x) => {
      const haut = x.pageNumber === 1 ? depart : 20;
      pdf.setDrawColor(...NOIR).setLineWidth(0.5).rect(M, haut, D - M, (x.cursor?.y ?? haut) - haut);
    },
  });
  y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const place = (h: number) => { if (y + h > BAS) { pdf.addPage(); y = 20; } };

  // Notes et mentions : préparées avant d'être écrites, pour connaître la place qu'il reste au tableau.
  const mentions: [string, string[]][] = [];
  const para = (tt: string, texte: string) => {
    if (texte.trim()) mentions.push([net(tt), pdf.setFont("helvetica", "normal").setFontSize(8).splitTextToSize(net(texte), D - M) as string[]]);
  };
  const reduit = !sansTva && d.lignes.some((l) => l.type === "ligne" && l.tva > 0 && l.tva < 20);
  para("Notes", d.notes);
  para("Conditions", d.conditions);
  if (reduit && fact?.type !== "avoir") para("TVA à taux réduit", facturation.mention_tva_reduite);
  if (devis) para("Gestion des déchets", facturation.gestion_dechets);
  if (fact && fact.type !== "avoir") {
    para("Retard de paiement", facturation.penalites);
    if (facturation.iban) para("Règlement par virement", `IBAN ${facturation.iban}${facturation.bic ? `   BIC ${facturation.bic}` : ""}\nRéférence à indiquer : ${numero}`);
  }
  para("Assurance professionnelle", L.assureur ? `${L.assureur}${L.assurance_police ? `, contrat n° ${L.assurance_police}` : ""}${L.assurance_zone ? `. Couverture géographique : ${L.assurance_zone}` : ""}.` : "");
  if (L.mediateur && client && "type" in client && client.type === "particulier") para("Médiateur de la consommation", L.mediateur);


  // Totaux
  const t = calculerTotaux(d.lignes);
  const tot: [string, string][] = sansTva ? [] : [["TOTAL HT", eur(t.total_ht)], ...t.parTaux.map((x) => [`TVA ${String(x.taux).replace(".", ",")} % sur ${eur(x.base)}`, eur(x.montant)] as [string, string])];
  tot.push([regime === "attente" ? "TOTAL HT" : franchise ? "TOTAL HT/TTC" : "TOTAL TTC", d.lignes.every(aRemplir) ? "" : eur(t.total_ttc)]);
  if (e.genre === "facture" && e.doc.type !== "avoir") {
    const paye = totalPaye(e.paiements, e.doc.id);
    if (paye) tot.push(["DÉJÀ RÉGLÉ", eur(-paye)], ["RESTE À PAYER", eur(resteAPayer(e.doc, e.paiements))]);
  }
  const mentionTva = franchise ? "TVA non applicable, article 293 B du CGI" : regime === "attente" ? "Montants hors taxes. Régime de TVA à préciser avant signature." : "";
  const identite = [L.siret && `N° SIRET ${L.siret}`, L.immatriculation, L.tva_intra && `TVA ${L.tva_intra}`, mentionTva].filter(Boolean).join(" - ");
  const hTot = tot.length === 1 ? 20 : tot.length * 8 + 9;
  const hMentions = mentions.reduce((h, [, l]) => h + l.length * 3.5 + 5.6, 0) + (devis ? 27 : 0);
  const X4 = D - LARGEURS[3];
  // Le tableau descend jusqu'en bas, comme sur le modèle, quand la page n'est pas pleine.
  const vide = BAS - y - hTot - 5 - hMentions;
  if (vide > 6 && !vierge) {
    const h = Math.min(vide, 75);
    pdf.setDrawColor(...NOIR).setLineWidth(0.2);
    for (const x of [M + LARGEURS[0], X4 - LARGEURS[2], X4]) pdf.line(x, y, x, y + h);
    pdf.setLineWidth(0.5).rect(M, y, D - M, h);
    y += h;
  }
  place(hTot);
  pdf.setDrawColor(...NOIR).setLineWidth(0.5);
  const texteIdentite = (x: number, yy: number, l: number) => {
    police(8);
    const li = pdf.splitTextToSize(net(identite), l) as string[];
    pdf.text(li, x, yy - ((li.length - 1) * 3.6) / 2, { align: "center", lineHeightFactor: 1.27 });
  };
  if (tot.length === 1) {
    pdf.rect(M, y, X4 - M, 20).rect(X4, y, D - X4, 9).rect(X4, y + 9, D - X4, 11);
    texteIdentite((M + X4) / 2, y + 11, X4 - M - 6);
    police(11, true);
    pdf.text(tot[0][0], (X4 + D) / 2, y + 6, { align: "center" });
    police(13, true);
    pdf.text(tot[0][1], D - 2, y + 16.4, { align: "right" });
  } else {
    tot.forEach(([a, b], i) => {
      const gras = i === tot.length - 1 || a === "TOTAL TTC" || a === "TOTAL HT/TTC";
      pdf.rect(M, y + i * 8, X4 - M, 8).rect(X4, y + i * 8, D - X4, 8);
      police(gras ? 11 : 10, gras);
      pdf.text(net(a), X4 - 3, y + i * 8 + 5.4, { align: "right" });
      pdf.text(b, D - 2, y + i * 8 + 5.4, { align: "right" });
    });
    pdf.rect(M, y + tot.length * 8, D - M, 9);
    texteIdentite((M + D) / 2, y + tot.length * 8 + 5.4, D - M - 6);
  }
  y += hTot + 5;

  for (const [tt, l] of mentions) {
    place(Math.min(l.length * 3.5 + 5, 50));
    police(8.5, true);
    pdf.text(tt, M, y);
    y += 3.8;
    police(8, false, GRIS);
    for (const x of l) { place(4); pdf.text(x, M, y); y += 3.5; }
    y += 1.8;
  }

  if (devis) {
    place(26);
    pdf.setDrawColor(...NOIR).setLineWidth(0.3).rect(XC, y - 1, D - XC, 25);
    police(9.5, true);
    pdf.text("BON POUR ACCORD", XC + 3, y + 4);
    police(8, false, GRIS);
    pdf.text(["Date, signature et mention manuscrite", net("« Bon pour accord »")], XC + 3, y + 8.4);
  }

  // Pied de page légal sur chaque page
  const pied = [[site.nom, L.forme_juridique, L.capital && `capital ${L.capital}`].filter(Boolean).join(", "), L.siret && `SIRET ${L.siret}`].filter(Boolean).join(" - ");
  const n = pdf.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i);
    pdf.setDrawColor(...FOND).setLineWidth(0.5).line(M, 280, 210 - M, 280);
    police(8, false, GRIS);
    pdf.text(net(pied), M, 285);
    pdf.text(`${numero === "Brouillon" ? "" : net(numero) + " – "}page ${i}/${n}`, 210 - M, 285, { align: "right" });
  }
  return pdf.output("blob");
}

export const nomPdf = (e: Entree) => `${e.genre === "devis" ? "Devis" : e.doc.type === "avoir" ? "Avoir" : "Facture"}-${e.doc.numero ?? (e.genre === "devis" && e.vierge ? "vierge" : "brouillon")}.pdf`;
