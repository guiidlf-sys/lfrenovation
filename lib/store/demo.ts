import type { Base, Client, EspaceClient, FichierJoint, NomTable, Tables } from "../types";
import { calculerTotaux, resteAPayer } from "../calculs";
import { DEMO_CLIENT_EMAIL, DEMO_EMAIL, DEMO_MOT_DE_PASSE, fichierPublic } from "../config";
import { PARAMETRES_FACTURATION, PARAMETRES_SITE } from "../contenu-defaut";
import { donneesDemo } from "../demo-data";
import { ajouterJours, aujourdhui, decouperAdresse, nomClient, nomFichierSur } from "../format";
import type { Magasin, MagasinClient, Parametres } from "./types";

type Etat = { tables: Base; parametres: Parametres; compteurs: Record<string, number>; motDePasse: string; connecte: boolean;
  /** Comptes clients créés dans ce navigateur, et celui qui est connecté. */
  acces: { id: string; email: string; motDePasse: string }[]; client: string | null };

/* Petit stockage clé/valeur sur IndexedDB, avec repli en mémoire si le navigateur l'interdit. */
const memoire = new Map<string, unknown>();
let base: Promise<IDBDatabase | null> | undefined;
const ouvrir = () =>
  (base ??= new Promise((ok) => {
    try {
      const r = indexedDB.open("lfrenovation-demo", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("kv");
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    } catch {
      ok(null);
    }
  }));
async function lire<T>(cle: string): Promise<T | undefined> {
  const db = await ouvrir();
  if (!db) return memoire.get(cle) as T | undefined;
  return new Promise((ok, ko) => {
    const r = db.transaction("kv").objectStore("kv").get(cle);
    r.onsuccess = () => ok(r.result as T | undefined);
    r.onerror = () => ko(r.error);
  });
}
async function ecrire(cle: string, valeur: unknown) {
  const db = await ouvrir();
  if (!db) {
    if (valeur === undefined) memoire.delete(cle);
    else memoire.set(cle, valeur);
    return;
  }
  return new Promise<void>((ok, ko) => {
    const tx = db.transaction("kv", "readwrite");
    if (valeur === undefined) tx.objectStore("kv").delete(cle);
    else tx.objectStore("kv").put(valeur, cle);
    tx.oncomplete = () => ok();
    tx.onerror = () => ko(tx.error);
  });
}

function etatInitial(): Etat {
  const tables = donneesDemo();
  const compteurs: Record<string, number> = {};
  for (const x of [...tables.devis, ...tables.factures]) {
    const m = x.numero?.match(/^(.+-\d{4})-(\d+)$/);
    if (m) compteurs[m[1]] = Math.max(compteurs[m[1]] ?? 0, Number(m[2]));
  }
  return {
    tables,
    parametres: structuredClone({ site: PARAMETRES_SITE, facturation: PARAMETRES_FACTURATION }),
    compteurs,
    motDePasse: DEMO_MOT_DE_PASSE,
    connecte: false,
    acces: tables.comptes_clients.map((k) => ({ id: k.id, email: DEMO_CLIENT_EMAIL, motDePasse: DEMO_MOT_DE_PASSE })),
    client: null,
  };
}

/** Une démonstration enregistrée avant l'arrivée des comptes clients reçoit les nouvelles rubriques. */
function completer(e: Etat): Etat {
  if (e.acces) return e;
  const neuf = etatInitial();
  const connus = new Set(e.tables.clients.map((c) => c.id));
  e.tables.messages = neuf.tables.messages.filter((m) => connus.has(m.client_id));
  e.tables.comptes_clients = neuf.tables.comptes_clients.filter((k) => connus.has(k.client_id));
  for (const x of e.tables.evenements) Object.assign(x, { statut: x.statut ?? "confirme", motif: x.motif ?? "" });
  return { ...e, acces: neuf.acces.filter((a) => e.tables.comptes_clients.some((k) => k.id === a.id)), client: null };
}

let cache: Promise<Etat> | undefined;
const charger = () => (cache ??= lire<Etat>("etat").then((e) => (e ? completer(e) : etatInitial())));

const sauver = async (e: Etat) => ecrire("etat", structuredClone(e));

const copie = <T>(x: T): T => structuredClone(x);
const canal = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("lfrenovation-demo");
const signaler = (t: NomTable | "parametres") => canal?.postMessage(t);

export const magasinDemo: Magasin = {
  demo: true,
  async session() {
    return (await charger()).connecte ? { email: DEMO_EMAIL, nom: "Démonstration" } : null;
  },
  async connexion(email, motDePasse) {
    const e = await charger();
    if (email.trim().toLowerCase() !== DEMO_EMAIL || motDePasse !== e.motDePasse)
      throw new Error("Adresse e-mail ou mot de passe incorrect.");
    e.connecte = true;
    await sauver(e);
  },
  async deconnexion() {
    const e = await charger();
    e.connecte = false;
    await sauver(e);
  },
  async changerMotDePasse(actuel, nouveau) {
    const e = await charger();
    if (actuel !== e.motDePasse) throw new Error("Le mot de passe actuel est incorrect.");
    e.motDePasse = nouveau;
    await sauver(e);
  },

  async lister(table) {
    return copie((await charger()).tables[table]);
  },
  async enregistrer(table, ligne) {
    const e = await charger();
    const l = copie(ligne);
    const liste = e.tables[table] as { id: string }[];
    const i = liste.findIndex((x) => x.id === l.id);
    // Mêmes garde-fous que les déclencheurs SQL.
    if (table === "devis" || table === "factures") {
      const d = l as unknown as Tables["devis"];
      const { total_ht, total_tva, total_ttc } = calculerTotaux(d.lignes);
      Object.assign(d, { total_ht, total_tva, total_ttc });
    }
    if (table === "factures") {
      const avant = liste[i] as Tables["factures"] | undefined;
      const n = l as unknown as Tables["factures"];
      if (avant && avant.statut !== "brouillon") {
        const fige = (f: Tables["factures"]) =>
          JSON.stringify([f.numero, f.type, f.client_id, f.lignes, f.date_emission, f.objet, f.conditions, f.notes, f.adresse_chantier]);
        if (fige(avant) !== fige(n) || n.statut === "brouillon")
          throw new Error("Une facture émise ne peut plus être modifiée. Établissez un avoir.");
      } else if (n.statut !== "brouillon" && !avant) throw new Error("Une facture commence toujours en brouillon.");
    }
    if (table === "paiements") {
      const p = l as unknown as Tables["paiements"];
      const f = e.tables.factures.find((x) => x.id === p.facture_id);
      if (!f || f.statut === "brouillon") throw new Error("Émettez la facture avant d'enregistrer un paiement.");
      const reste = resteAPayer(f, e.tables.paiements.filter((x) => x.id !== p.id));
      if (!p.montant || (f.total_ttc >= 0 ? p.montant < 0 || p.montant > reste : p.montant > 0 || p.montant < reste))
        throw new Error("Le montant dépasse le reste à payer.");
    }
    if (table === "messages") {
      const n = l as unknown as Tables["messages"];
      const avant = liste[i] as Tables["messages"] | undefined;
      // Un message envoyé ne se réécrit pas : seule la date de lecture change.
      Object.assign(n, avant ? { ...avant, lu_at: n.lu_at } : { auteur: "entreprise", created_at: new Date().toISOString() });
    }
    if (i >= 0) liste[i] = l;
    else liste.push(l);
    await sauver(e);
    signaler(table);
    return copie(l);
  },
  async supprimer(table, id) {
    const e = await charger();
    const t = e.tables;
    if (table === "factures" && t.factures.find((f) => f.id === id)?.statut !== "brouillon")
      throw new Error("Une facture émise ne peut pas être supprimée. Établissez un avoir.");
    if (table === "clients" && [...t.factures].some((f) => f.client_id === id && f.statut !== "brouillon"))
      throw new Error("Ce client a des factures émises : elles doivent être conservées.");
    (t[table] as { id: string }[]) = (t[table] as { id: string }[]).filter((x) => x.id !== id);
    if (table === "clients") {
      t.messages = t.messages.filter((m) => m.client_id !== id);
      t.comptes_clients = t.comptes_clients.filter((k) => k.client_id !== id);
    }
    const liens: Partial<Record<NomTable, string>> = { clients: "client_id", chantiers: "chantier_id", devis: "devis_id" };
    const cle = liens[table];
    if (cle)
      for (const lignes of Object.values(t) as Record<string, unknown>[][])
        for (const x of lignes) if (x[cle] === id) x[cle] = null;
    await sauver(e);
    signaler(table);
  },

  async parametres() {
    return copie((await charger()).parametres);
  },
  async enregistrerParametres(id, data) {
    const e = await charger();
    e.parametres[id] = copie(data);
    await sauver(e);
    signaler("parametres");
  },

  async numeroDevis(date) {
    const e = await charger();
    const cle = `${e.parametres.facturation.prefixe_devis}-${date.slice(0, 4)}`;
    e.compteurs[cle] = (e.compteurs[cle] ?? 0) + 1;
    await sauver(e);
    return `${cle}-${String(e.compteurs[cle]).padStart(4, "0")}`;
  },
  async emettreFacture(id) {
    const e = await charger();
    const f = e.tables.factures.find((x) => x.id === id);
    const c = e.tables.clients.find((x) => x.id === f?.client_id);
    if (!f || f.statut !== "brouillon") throw new Error("Cette facture est déjà émise.");
    if (!c) throw new Error("Choisissez un client avant d'émettre la facture.");
    if (!f.total_ttc) throw new Error("Le montant de la facture est nul.");
    const jours = Math.max(0, Math.round((Date.parse(f.date_echeance) - Date.parse(f.date_emission)) / 864e5));
    f.date_emission = aujourdhui();
    const ech = new Date(`${f.date_emission}T12:00`);
    ech.setDate(ech.getDate() + jours);
    f.date_echeance = ech.toISOString().slice(0, 10);
    const cle = `${e.parametres.facturation.prefixe_facture}-${f.date_emission.slice(0, 4)}`;
    e.compteurs[cle] = (e.compteurs[cle] ?? 0) + 1;
    f.numero = `${cle}-${String(e.compteurs[cle]).padStart(4, "0")}`;
    f.client_fige = copie(c);
    f.statut = "emise";
    if (f.type === "avoir" && f.avoir_de) {
      const origine = e.tables.factures.find((x) => x.id === f.avoir_de);
      if (origine) origine.statut = "annulee";
    }
    await sauver(e);
    signaler("factures");
    return copie(f);
  },

  async televerser(_seau, dossier, fichier) {
    const path = `demo:${dossier}/${crypto.randomUUID()}-${nomFichierSur(fichier.name)}`;
    await ecrire(path, new Blob([await fichier.arrayBuffer()], { type: fichier.type }));
    return { path, nom: fichier.name, taille: fichier.size, mime: fichier.type } satisfies FichierJoint;
  },
  async adresse(_seau, path) {
    if (!path.startsWith("demo:")) return fichierPublic(path);
    const b = await lire<Blob>(path);
    if (!b) throw new Error("Fichier introuvable.");
    return URL.createObjectURL(b);
  },
  async effacerFichier(_seau, path) {
    if (path.startsWith("demo:")) await ecrire(path, undefined);
  },
  async lireFichier(_seau, path) {
    if (!path.startsWith("demo:")) return (await fetch(fichierPublic(path))).blob();
    const b = await lire<Blob>(path);
    if (!b) throw new Error("Fichier introuvable.");
    return b;
  },

  async relierCompte(depuis, vers) {
    const e = await charger();
    const t = e.tables;
    if (t.comptes_clients.some((k) => k.client_id === vers)) throw new Error("La fiche choisie a déjà un compte client.");
    if (t.factures.some((f) => f.client_id === depuis && f.statut !== "brouillon"))
      throw new Error("Cette fiche a des factures émises : elle ne peut pas être réunie à une autre.");
    for (const lignes of Object.values(t) as Record<string, unknown>[][]) for (const x of lignes) if (x.client_id === depuis) x.client_id = vers;
    t.clients = t.clients.filter((c) => c.id !== depuis);
    await sauver(e);
    signaler("clients");
  },
  async envoyerDemande({ site_web, ...demande }, fichiers) {
    if (site_web) return;
    const moi = await clientConnecte();
    const joints = [];
    for (const f of fichiers) joints.push(await magasinDemo.televerser("prive", "demandes", f));
    const e = await charger();
    e.tables.demandes.push({
      ...demande,
      id: crypto.randomUUID(),
      fichiers: joints,
      statut: "nouvelle",
      email: moi.acces.email,
      client_id: moi.fiche.id,
      created_at: new Date().toISOString(),
    });
    const fiche = e.tables.clients.find((c) => c.id === moi.fiche.id)!;
    fiche.telephone ||= demande.telephone;
    if (!fiche.adresse && !fiche.ville) Object.assign(fiche, decouperAdresse(demande.adresse));
    await sauver(e);
    signaler("demandes");
  },
  ecouter(rappel) {
    // Un autre onglet a modifié la démo : on relit l'état enregistré.
    const f = (m: MessageEvent) => {
      cache = undefined;
      rappel(m.data);
    };
    canal?.addEventListener("message", f);
    return () => canal?.removeEventListener("message", f);
  },
};

/** Remet la démonstration à son état d'origine. */
export async function reinitialiserDemo() {
  const e = etatInitial();
  e.connecte = true;
  cache = Promise.resolve(e);
  await sauver(e);
}

/* ---------------------------------------------------------------- Espace client */
async function clientConnecte() {
  const e = await charger();
  const acces = e.acces.find((a) => a.id === e.client);
  if (!acces) throw new Error("Connectez-vous à votre compte.");
  let compte = e.tables.comptes_clients.find((k) => k.id === acces.id);
  if (!compte) {
    // La fiche a été supprimée depuis l'espace pro : on en rouvre une.
    const fiche = ficheVide({ nom: acces.email.split("@")[0], email: acces.email });
    e.tables.clients.push(fiche);
    compte = { id: acces.id, client_id: fiche.id, visite_vue_at: new Date().toISOString(), created_at: new Date().toISOString() };
    e.tables.comptes_clients.push(compte);
  }
  return { e, acces, compte, fiche: e.tables.clients.find((c) => c.id === compte.client_id)! };
}
const ficheVide = (plus: Partial<Client>): Client => ({
  id: crypto.randomUUID(), type: "particulier", nom: "", prenom: "", societe: "", siret: "", telephone: "", email: "", adresse: "",
  code_postal: "", ville: "", notes: "", created_at: new Date().toISOString(), ...plus,
});

export const espaceDemo: MagasinClient = {
  async session() {
    const e = await charger();
    return e.acces.find((a) => a.id === e.client)?.email ?? (e.connecte ? DEMO_EMAIL : null);
  },
  async inscrire({ email, motDePasse, prenom, nom, telephone }) {
    const e = await charger();
    const adresse = email.trim().toLowerCase();
    if (adresse === DEMO_EMAIL || e.acces.some((a) => a.email === adresse)) throw new Error("Un compte existe déjà avec cette adresse. Connectez-vous.");
    const fiche = ficheVide({ nom, prenom, telephone, email: adresse });
    const id = crypto.randomUUID();
    e.tables.clients.push(fiche);
    e.tables.comptes_clients.push({ id, client_id: fiche.id, visite_vue_at: null, created_at: fiche.created_at });
    e.acces.push({ id, email: adresse, motDePasse });
    e.client = id;
    await sauver(e);
    signaler("clients");
    signaler("comptes_clients");
    return "ouvert";
  },
  async connecter(email, motDePasse) {
    const e = await charger();
    const adresse = email.trim().toLowerCase();
    if (adresse === DEMO_EMAIL) {
      await magasinDemo.connexion(email, motDePasse);
      await espaceDemo.deconnecter();
      return "pro";
    }
    const a = e.acces.find((x) => x.email === adresse && x.motDePasse === motDePasse);
    if (!a) throw new Error("Adresse e-mail ou mot de passe incorrect.");
    e.client = a.id;
    await sauver(e);
    return "client";
  },
  async deconnecter() {
    const e = await charger();
    e.client = null;
    await sauver(e);
  },
  async charger() {
    if (!(await charger()).client) return null;
    const { e, compte, fiche } = await clientConnecte();
    const t = e.tables;
    const miens = <T extends { client_id: string | null }>(l: T[]) => l.filter((x) => x.client_id === fiche.id);
    const factures = miens(t.factures).filter((f) => f.statut !== "brouillon").sort((a, b) => b.date_emission.localeCompare(a.date_emission));
    const { notes: _n, created_at: _c, ...client } = fiche;
    // Mêmes filtres que la fonction SQL `mon_espace()`.
    const r: EspaceClient = {
      client,
      visite_vue: !!compte.visite_vue_at,
      demandes: miens(t.demandes).sort((a, b) => b.created_at.localeCompare(a.created_at)),
      devis: miens(t.devis).filter((d) => d.statut !== "brouillon").sort((a, b) => b.date_emission.localeCompare(a.date_emission)),
      factures,
      paiements: t.paiements.filter((p) => factures.some((f) => f.id === p.facture_id)).map((p) => ({ ...p, note: "" })),
      messages: miens(t.messages).sort((a, b) => a.created_at.localeCompare(b.created_at)),
      rdv: [
        ...miens(t.evenements).filter((x) => ["rdv_client", "visite", "travaux"].includes(x.type))
          .map(({ id, type, debut, fin, journee, lieu, statut, motif }) => ({ id, type, debut, fin, journee, lieu, statut, motif })),
        ...miens(t.chantiers).filter((h) => h.date_debut).map((h) => ({ id: h.id, type: "travaux" as const, debut: h.date_debut!, fin: h.date_fin ?? h.date_debut!, journee: true, lieu: h.adresse, statut: "confirme" as const, motif: "" })),
      ].sort((a, b) => a.debut.localeCompare(b.debut)),
      facturation: e.parametres.facturation,
    };
    return copie(r);
  },
  async envoyerMessage(texte, fichiers) {
    const { e, fiche } = await clientConnecte();
    const joints = [];
    for (const f of fichiers) joints.push(await magasinDemo.televerser("prive", `messages/${fiche.id}`, f));
    if (!texte.trim() && !joints.length) throw new Error("Écrivez un message ou joignez une photo.");
    e.tables.messages.push({ id: crypto.randomUUID(), client_id: fiche.id, auteur: "client", texte: texte.trim(), fichiers: joints, lu_at: null, created_at: new Date().toISOString() });
    await sauver(e);
    signaler("messages");
  },
  async marquerLus() {
    const { e, fiche } = await clientConnecte();
    for (const m of e.tables.messages) if (m.client_id === fiche.id && m.auteur === "entreprise") m.lu_at ??= new Date().toISOString();
    await sauver(e);
    signaler("messages");
  },
  async demanderRdv(debut, fin, motif) {
    const { e, fiche } = await clientConnecte();
    if (debut.slice(0, 10) < ajouterJours(aujourdhui(), 1) || fin <= debut) throw new Error("Choisissez un jour à partir de demain.");
    if (e.tables.evenements.filter((x) => x.client_id === fiche.id && x.statut === "demande").length >= 3)
      throw new Error("Vous avez déjà trois demandes en attente. Nous revenons vers vous très vite.");
    e.tables.evenements.push({
      id: crypto.randomUUID(), titre: `Rendez-vous avec ${nomClient(fiche)}`, type: "rdv_client", debut, fin, journee: false, client_id: fiche.id, chantier_id: null,
      lieu: [fiche.adresse, `${fiche.code_postal} ${fiche.ville}`.trim()].filter(Boolean).join(", "), notes: "", statut: "demande", motif: motif.trim(), created_at: new Date().toISOString(),
    });
    await sauver(e);
    signaler("evenements");
  },
  async annulerRdv(id) {
    const { e, fiche } = await clientConnecte();
    e.tables.evenements = e.tables.evenements.filter((x) => !(x.id === id && x.client_id === fiche.id && x.statut === "demande"));
    await sauver(e);
    signaler("evenements");
  },
  async terminerVisite() {
    const { e, compte } = await clientConnecte();
    compte.visite_vue_at ??= new Date().toISOString();
    await sauver(e);
  },
  ecouter: (rappel) => magasinDemo.ecouter(rappel),
};
