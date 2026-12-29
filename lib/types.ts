/** Modèle de données partagé par le site, l'espace pro, la démo et Supabase. */
export type UUID = string;
/** Date au format AAAA-MM-JJ. */
export type DateISO = string;

export type LigneDocument = {
  id: string;
  type: "ligne" | "titre";
  designation: string;
  quantite: number;
  unite: string;
  prix: number;
  tva: number;
};

export type Client = {
  id: UUID;
  type: "particulier" | "professionnel";
  nom: string;
  prenom: string;
  societe: string;
  siret: string;
  telephone: string;
  email: string;
  adresse: string;
  code_postal: string;
  ville: string;
  notes: string;
  created_at: string;
};

export type FichierJoint = { path: string; nom: string; taille: number; mime: string };

export type StatutDemande = "nouvelle" | "en_cours" | "traitee" | "archivee";
export type Demande = {
  id: UUID;
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
  adresse: string;
  type_travaux: string;
  surface: string;
  budget: string;
  description: string;
  date_souhaitee: DateISO | null;
  fichiers: FichierJoint[];
  statut: StatutDemande;
  client_id: UUID | null;
  created_at: string;
};

export type StatutDevis = "brouillon" | "envoye" | "en_attente" | "accepte" | "refuse" | "expire";
export type Devis = {
  id: UUID;
  numero: string | null;
  source: "cree" | "importe";
  fichier: FichierJoint | null;
  client_id: UUID | null;
  chantier_id: UUID | null;
  objet: string;
  adresse_chantier: string;
  date_emission: DateISO;
  date_validite: DateISO | null;
  date_travaux: DateISO | null;
  duree_travaux: string;
  date_reponse: DateISO | null;
  statut: StatutDevis;
  lignes: LigneDocument[];
  total_ht: number;
  total_tva: number;
  total_ttc: number;
  notes: string;
  conditions: string;
  created_at: string;
};

export type TypeFacture = "facture" | "acompte" | "solde" | "avoir";
export type StatutFacture = "brouillon" | "emise" | "annulee";
/** Copie des coordonnées au jour de l'émission : une facture émise ne change plus. */
export type ClientFige = Pick<
  Client,
  "type" | "nom" | "prenom" | "societe" | "siret" | "adresse" | "code_postal" | "ville" | "email" | "telephone"
>;
export type Facture = {
  id: UUID;
  numero: string | null;
  type: TypeFacture;
  client_id: UUID | null;
  devis_id: UUID | null;
  chantier_id: UUID | null;
  avoir_de: UUID | null;
  objet: string;
  adresse_chantier: string;
  date_emission: DateISO;
  date_echeance: DateISO;
  date_prestation: DateISO | null;
  statut: StatutFacture;
  lignes: LigneDocument[];
  total_ht: number;
  total_tva: number;
  total_ttc: number;
  notes: string;
  conditions: string;
  client_fige: ClientFige | null;
  derniere_relance: DateISO | null;
  created_at: string;
};

export type Paiement = {
  id: UUID;
  facture_id: UUID;
  date: DateISO;
  montant: number;
  moyen: string;
  note: string;
  created_at: string;
};

export type StatutChantier = "a_venir" | "en_cours" | "en_pause" | "termine";
export type Tache = { id: string; texte: string; fait: boolean };
export type PhotoChantier = { id: string; path: string; phase: "avant" | "pendant" | "apres"; nom: string };
export type Chantier = {
  id: UUID;
  nom: string;
  client_id: UUID | null;
  adresse: string;
  date_debut: DateISO | null;
  date_fin: DateISO | null;
  budget: number;
  statut: StatutChantier;
  taches: Tache[];
  photos: PhotoChantier[];
  notes: string;
  created_at: string;
};

export type TypeEvenement =
  | "rdv_client"
  | "visite"
  | "travaux"
  | "echeance_devis"
  | "echeance_facture"
  | "rappel";
export type Evenement = {
  id: UUID;
  titre: string;
  type: TypeEvenement;
  /** Date-heure locale (AAAA-MM-JJTHH:mm) ou date seule si journée entière. Fin incluse. */
  debut: string;
  fin: string;
  journee: boolean;
  client_id: UUID | null;
  chantier_id: UUID | null;
  lieu: string;
  notes: string;
  /** « demande » : proposé par le client depuis son espace, à confirmer. */
  statut: StatutRdv;
  /** Ce que le client a écrit en demandant le rendez-vous. */
  motif: string;
  created_at: string;
};
export type StatutRdv = "confirme" | "demande" | "refuse";

export type Message = {
  id: UUID;
  client_id: UUID;
  auteur: "client" | "entreprise";
  texte: string;
  fichiers: FichierJoint[];
  /** Date de lecture par le destinataire. */
  lu_at: string | null;
  created_at: string;
};
/** Lien entre un compte de connexion et sa fiche client. */
export type CompteClient = { id: UUID; client_id: UUID; visite_vue_at: string | null; created_at: string };

/** Ce qu'un client voit : ses données seulement, sans notes internes ni brouillons. */
export type RdvClient = Pick<Evenement, "id" | "type" | "debut" | "fin" | "journee" | "lieu" | "statut" | "motif">;
export type EspaceClient = {
  client: Omit<Client, "notes" | "created_at">;
  visite_vue: boolean;
  demandes: Demande[];
  devis: Devis[];
  factures: Facture[];
  paiements: Paiement[];
  messages: Message[];
  rdv: RdvClient[];
  facturation: ParametresFacturation;
};

export type DocumentFichier = {
  id: UUID;
  nom: string;
  categorie: string;
  path: string;
  mime: string;
  taille: number;
  client_id: UUID | null;
  chantier_id: UUID | null;
  created_at: string;
};

export type Prestation = {
  id: UUID;
  slug: string;
  titre: string;
  icone: string;
  resume: string;
  description: string;
  points: string[];
  photo: string;
  ordre: number;
  actif: boolean;
};

export type PhotoRealisation = { src: string; legende: string };
export type Realisation = {
  id: UUID;
  titre: string;
  categorie: string;
  ville: string;
  annee: string;
  description: string;
  photos: PhotoRealisation[];
  avant: string | null;
  apres: string | null;
  /** Vrai tant que le chantier est un exemple d'illustration, et non une réalisation de l'entreprise. */
  illustratif: boolean;
  publie: boolean;
  ordre: number;
};

export type ParametresSite = {
  nom: string;
  slogan: string;
  titre_accueil: string;
  texte_accueil: string;
  presentation: string;
  a_propos: string;
  savoir_faire: string;
  engagements: { titre: string; texte: string }[];
  telephone: string;
  email: string;
  adresse: string;
  code_postal: string;
  ville: string;
  horaires: { jour: string; heures: string }[];
  logo: string | null;
  photos_accueil: string[];
  photo_presentation: string;
  photo_a_propos: string;
  legal: {
    forme_juridique: string;
    capital: string;
    siret: string;
    immatriculation: string;
    tva_intra: string;
    responsable: string;
    assureur: string;
    assurance_police: string;
    assurance_zone: string;
    mediateur: string;
    hebergeur: string;
  };
};

export type ParametresFacturation = {
  prefixe_devis: string;
  prefixe_facture: string;
  validite_devis_jours: number;
  echeance_jours: number;
  /** « attente » : régime pas encore connu. Aucune TVA ni mention de franchise n'apparaît. */
  regime_tva: "normal" | "franchise" | "attente";
  tva_defaut: number;
  acompte_defaut: number;
  iban: string;
  bic: string;
  conditions_devis: string;
  conditions_facture: string;
  mention_tva_reduite: string;
  penalites: string;
  gestion_dechets: string;
};

export type LigneParametres =
  | { id: "site"; data: ParametresSite }
  | { id: "facturation"; data: ParametresFacturation };

export type Tables = {
  clients: Client;
  demandes: Demande;
  devis: Devis;
  factures: Facture;
  paiements: Paiement;
  chantiers: Chantier;
  evenements: Evenement;
  documents: DocumentFichier;
  messages: Message;
  comptes_clients: CompteClient;
  prestations: Prestation;
  realisations: Realisation;
};
export type NomTable = keyof Tables;
/** Tout le contenu de la base, table par table. */
export type Base = { [K in NomTable]: Tables[K][] };
export const NOMS_TABLES: NomTable[] = [
  "clients",
  "demandes",
  "devis",
  "factures",
  "paiements",
  "chantiers",
  "evenements",
  "documents",
  "messages",
  "comptes_clients",
  "prestations",
  "realisations",
];

export type ContenuSite = {
  parametres: ParametresSite;
  prestations: Prestation[];
  realisations: Realisation[];
};
