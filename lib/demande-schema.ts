import { z } from "zod";
import { NB_MAX_FICHIERS_DEMANDE, TAILLE_MAX_FICHIER, TYPES_FICHIERS } from "./config";

const texte = (max: number) => z.string().trim().max(max).default("");
export const schemaDemande = z.object({
  nom: z.string().trim().min(1, "Indiquez votre nom.").max(120),
  prenom: z.string().trim().min(1, "Indiquez votre prénom.").max(120),
  telephone: z.string().trim().regex(/^[\d\s+().-]{10,20}$/, "Indiquez un numéro de téléphone valide."),
  email: z.email("Indiquez une adresse e-mail valide.").max(200),
  adresse: z.string().trim().min(3, "Indiquez la ville ou l'adresse du chantier.").max(300),
  type_travaux: z.string().trim().min(1, "Choisissez un type de travaux.").max(200),
  surface: texte(60),
  budget: texte(60),
  description: z.string().trim().min(10, "Décrivez votre projet en quelques mots.").max(5000),
  date_souhaitee: z.iso.date().nullable().default(null),
  site_web: texte(200),
});
export const schemaFichiers = z.object({
  dossier: z.uuid(),
  fichiers: z
    .array(z.object({
      nom: z.string().min(1).max(200),
      type: z.enum(TYPES_FICHIERS as [string, ...string[]], "Format de fichier non accepté."),
      taille: z.number().int().positive().max(TAILLE_MAX_FICHIER, "Fichier trop lourd (15 Mo maximum)."),
    }))
    .min(1)
    .max(NB_MAX_FICHIERS_DEMANDE),
});
