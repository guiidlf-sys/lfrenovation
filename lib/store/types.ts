import type { EspaceClient, Facture, FichierJoint, NomTable, ParametresFacturation, ParametresSite, Tables } from "../types";

export type Seau = "prive" | "public";
export type Session = { email: string; prenom: string } | null;
export type Parametres = { site: ParametresSite; facturation: ParametresFacturation };
export type Inscription = { prenom: string; nom: string; telephone: string; email: string; motDePasse: string };
export type NouvelleDemande = Omit<Tables["demandes"], "id" | "fichiers" | "statut" | "client_id" | "created_at"> & {
  /** Champ piège invisible : rempli uniquement par les robots. */
  site_web?: string;
};

/**
 * Tout l'espace pro passe par cette interface. Deux versions existent :
 * `demo.ts` (navigateur, données fictives) et `supabase.ts` (données réelles).
 */
export interface Magasin {
  readonly demo: boolean;
  session(): Promise<Session>;
  connexion(email: string, motDePasse: string): Promise<void>;
  deconnexion(): Promise<void>;
  changerMotDePasse(actuel: string, nouveau: string): Promise<void>;

  lister<T extends NomTable>(table: T): Promise<Tables[T][]>;
  enregistrer<T extends NomTable>(table: T, ligne: Tables[T]): Promise<Tables[T]>;
  supprimer(table: NomTable, id: string): Promise<void>;

  parametres(): Promise<Parametres>;
  enregistrerParametres<K extends keyof Parametres>(id: K, data: Parametres[K]): Promise<void>;

  /** Réserve le prochain numéro de devis (sans doublon, même depuis deux appareils). */
  numeroDevis(date: string): Promise<string>;
  /** Attribue le numéro définitif, fige les coordonnées du client et verrouille la facture. */
  emettreFacture(id: string): Promise<Facture>;

  televerser(seau: Seau, dossier: string, fichier: File): Promise<FichierJoint>;
  /** Adresse affichable d'un fichier (temporaire pour les fichiers privés). */
  adresse(seau: Seau, path: string): Promise<string>;
  effacerFichier(seau: Seau, path: string): Promise<void>;
  lireFichier(seau: Seau, path: string): Promise<Blob>;

  /** Réunit la fiche créée par l'inscription d'un client et sa fiche existante. */
  relierCompte(depuis: string, vers: string): Promise<void>;

  /** Réservé aux clients connectés. */
  envoyerDemande(demande: NouvelleDemande, fichiers: File[]): Promise<void>;
  /** Prévient quand des données changent sur un autre appareil. Renvoie la fonction d'arrêt. */
  ecouter(rappel: (table: NomTable | "parametres") => void): () => void;
}

/** Tout l'espace client passe par cette interface, en deux versions elle aussi. */
export interface MagasinClient {
  /** Adresse e-mail du client connecté, ou null. */
  session(): Promise<string | null>;
  /** « email » : un lien de confirmation vient de partir, le compte n'est pas encore ouvert. */
  inscrire(i: Inscription): Promise<"ouvert" | "email">;
  /** Renvoie « pro » si l'adresse est celle de l'entreprise. */
  connecter(email: string, motDePasse: string): Promise<"client" | "pro">;
  deconnecter(): Promise<void>;
  /** Null si personne n'est connecté, ou si c'est le compte de l'entreprise. */
  charger(): Promise<EspaceClient | null>;
  envoyerMessage(texte: string, fichiers: File[]): Promise<void>;
  marquerLus(): Promise<void>;
  demanderRdv(debut: string, fin: string, motif: string): Promise<void>;
  annulerRdv(id: string): Promise<void>;
  terminerVisite(): Promise<void>;
  ecouter(rappel: () => void): () => void;
}
