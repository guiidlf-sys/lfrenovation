/** Sans clés Supabase, le site tourne en démonstration : données fictives, gardées dans le navigateur. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_CLE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const MODE_DEMO = !SUPABASE_URL || !SUPABASE_CLE;
// Sans adresse indiquée, on prend celle que Vercel attribue au projet.
const vercel = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
export const URL_SITE = (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");

export const DEMO_EMAIL = "demo@exemple.fr";
/** Client fictif dont l'espace est déjà rempli. */
export const DEMO_CLIENT_EMAIL = "claire@exemple.fr";
export const DEMO_MOT_DE_PASSE = "demo1234";

export const TAILLE_MAX_FICHIER = 15 * 1024 * 1024;
export const NB_MAX_FICHIERS_DEMANDE = 8;
/** Types acceptés, vérifiés aussi par les règles du stockage Supabase. */
export const TYPES_FICHIERS = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];
export const ACCEPT_FICHIERS = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.doc,.docx,.xls,.xlsx";

/** Racine des fichiers du dossier public. Seul l'aperçu autonome la change (chemins relatifs). */
const RACINE = process.env.NEXT_PUBLIC_RACINE ?? "/";
export const fichierPublic = (chemin: string) => (chemin.startsWith("/") ? RACINE + chemin.slice(1) : chemin);
