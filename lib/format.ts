const eurosFmt = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const eurosRondFmt = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const euros = (n: number) => eurosFmt.format(n || 0);
export const eurosRond = (n: number) => eurosRondFmt.format(n || 0);
export const nombre = (n: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 }).format(n || 0);

const p2 = (n: number) => String(n).padStart(2, "0");
/** Date locale au format AAAA-MM-JJ (jamais en UTC, pour ne pas changer de jour le soir). */
export const versISO = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const versISOHeure = (d: Date) => `${versISO(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const aujourdhui = () => versISO(new Date());
export const depuisISO = (s: string) => (s.length === 10 ? new Date(`${s}T00:00`) : new Date(s));
export function ajouterJours(s: string, jours: number) {
  const d = depuisISO(s);
  d.setDate(d.getDate() + jours);
  return versISO(d);
}

export const dateFr = (s: string | null | undefined) =>
  s ? depuisISO(s).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "–";
export const dateLongue = (s: string) =>
  depuisISO(s).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
export const heureFr = (s: string) =>
  s.length > 10 ? depuisISO(s).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "";

export function taille(octets: number) {
  if (octets < 1024 * 1024) return `${Math.max(1, Math.round(octets / 1024))} Ko`;
  return `${(octets / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;
}

/** Texte sans accents ni majuscules, pour une recherche tolérante. */
export const normaliser = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Vrai si tous les mots cherchés sont présents dans au moins un des champs. */
export function correspond(recherche: string, ...champs: (string | null | undefined)[]) {
  const texte = normaliser(champs.filter(Boolean).join(" "));
  const compact = texte.replace(/\s/g, "");
  return normaliser(recherche)
    .split(/\s+/)
    .filter(Boolean)
    .every((m) => texte.includes(m) || compact.includes(m));
}

export const nomClient = (c?: { nom: string; prenom: string; societe: string } | null) =>
  c ? c.societe || `${c.prenom} ${c.nom}`.trim() || "Client sans nom" : "Sans client";

/** Sépare « 12 rue X, 77500 Chelles » en champs de la fiche client. */
export function decouperAdresse(s: string) {
  const m = s.match(/^(.*?)[,\s]*\b(\d{5})\s+(.+)$/);
  return { adresse: (m ? m[1] : s).trim(), code_postal: m?.[2] ?? "", ville: m?.[3]?.trim() ?? "" };
}

export const nomFichierSur = (nom: string) => {
  const [, base, ext] = nom.match(/^(.*?)(\.[a-zA-Z0-9]{1,5})?$/) ?? [];
  return (normaliser(base || "fichier").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "fichier").slice(0, 80) + (ext ?? "").toLowerCase();
};

export const telLien = (t: string) => `tel:${t.replace(/[^\d+]/g, "")}`;

/** Salutation selon l'heure : bonjour le matin, bon après-midi dès midi, bonsoir à partir de 18 h et la nuit. */
export const salut = (heure: number) => (heure < 5 || heure >= 18 ? "Bonsoir" : heure < 12 ? "Bonjour" : "Bon après-midi");

/** Prénom du dirigeant (Paramètres, « Dirigeant »), ou nom de l'entreprise s'il n'est pas renseigné. */
export const interlocuteur = (s: { nom: string; legal: { responsable: string } }) => s.legal.responsable.trim().split(/\s+/)[0] || s.nom;
