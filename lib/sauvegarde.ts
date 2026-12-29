import { strToU8, zip, type AsyncZippable } from "fflate";
import type { Base } from "./types";
import { magasin, type Parametres, type Seau } from "./store";
import { csvClients, csvDevis, csvFactures, csvPaiements } from "./csv";
import { aujourdhui, nomFichierSur } from "./format";

/** Archive complète : tableaux pour Excel, données brutes et tous les fichiers déposés. */
export async function creerSauvegarde(db: Base, parametres: Parametres, avancer: (fait: number, total: number) => void) {
  const contenu: AsyncZippable = {
    "tableaux/clients.csv": strToU8(csvClients(db.clients)),
    "tableaux/devis.csv": strToU8(csvDevis(db.devis, db.clients)),
    "tableaux/factures.csv": strToU8(csvFactures(db.factures, db.paiements, db.clients)),
    "tableaux/paiements.csv": strToU8(csvPaiements(db.paiements, db.factures, db.clients)),
    "donnees.json": strToU8(JSON.stringify({ version: 1, date: new Date().toISOString(), parametres, tables: db }, null, 2)),
  };
  const f: { seau: Seau; path: string; nom: string; dossier: string }[] = [
    ...db.documents.map((d) => ({ seau: "prive" as const, path: d.path, nom: d.nom, dossier: `documents/${nomFichierSur(d.categorie)}` })),
    ...db.devis.flatMap((d) => (d.fichier ? [{ seau: "prive" as const, path: d.fichier.path, nom: d.fichier.nom, dossier: "devis-importes" }] : [])),
    ...db.demandes.flatMap((d) => d.fichiers.map((x) => ({ seau: "prive" as const, path: x.path, nom: x.nom, dossier: "demandes" }))),
    ...db.messages.flatMap((m) => m.fichiers.map((x) => ({ seau: "prive" as const, path: x.path, nom: x.nom, dossier: "messages" }))),
    ...db.chantiers.flatMap((c) => c.photos.map((x) => ({ seau: "prive" as const, path: x.path, nom: x.nom, dossier: `chantiers/${nomFichierSur(c.nom)}` }))),
  ];
  const manquants: string[] = [];
  for (const [i, x] of f.entries()) {
    avancer(i, f.length);
    try {
      const ext = x.path.match(/\.\w+$/)?.[0] ?? "";
      const nom = nomFichierSur(x.nom).replace(/\.\w+$/, "");
      contenu[`fichiers/${x.dossier}/${String(i + 1).padStart(4, "0")}-${nom}${ext}`] = [new Uint8Array(await (await magasin.lireFichier(x.seau, x.path)).arrayBuffer()), { level: 0 }];
    } catch {
      manquants.push(`${x.dossier} / ${x.nom}`);
    }
  }
  if (manquants.length) contenu["FICHIERS-MANQUANTS.txt"] = strToU8(manquants.join("\n"));
  const octets = await new Promise<Uint8Array>((ok, ko) => zip(contenu, { level: 6 }, (e, d) => (e ? ko(e) : ok(d))));
  return { blob: new Blob([octets as BlobPart], { type: "application/zip" }), nom: `sauvegarde-lfrenovation-${aujourdhui()}.zip`, manquants: manquants.length };
}
