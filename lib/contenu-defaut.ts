import type { ContenuSite, ParametresFacturation, ParametresSite, Prestation, Realisation } from "./types";

/**
 * Contenu de départ du site. Tout est modifiable ensuite depuis Espace pro > Paramètres.
 * Les champs vides s'affichent « À compléter » : aucune information légale n'est inventée.
 */
export const TELEPHONE_PROVISOIRE = "01 99 00 00 00"; // numéro réservé à la fiction par l'Arcep
export const EMAIL_PROVISOIRE = "contact@exemple.fr";

export const PARAMETRES_SITE: ParametresSite = {
  nom: "Rénovation LF",
  slogan: "Rénovation tous corps d'état à Chelles",
  titre_accueil: "Votre maison mérite des travaux bien faits.",
  texte_accueil:
    "Rénovation complète, cuisine, salle de bains, façade : Rénovation LF prend en charge vos travaux à Chelles et dans toute l'Île-de-France, du premier rendez-vous à la remise des clés.",
  presentation:
    "Rénovation LF est une entreprise de rénovation installée à Chelles, en Seine-et-Marne. Vous avez un seul interlocuteur pour tous les corps d'état : il visite, il chiffre, il suit le chantier et il en répond.",
  a_propos:
    "Nous rénovons des maisons et des appartements avec une idée simple : travailler chez vous comme nous le ferions chez nous. Cela veut dire arriver à l'heure, protéger ce qui doit l'être, expliquer ce que l'on fait et laisser un lieu propre.",
  savoir_faire:
    "Maçonnerie, plâtrerie, électricité, plomberie, carrelage, peinture : une rénovation réussie dépend surtout de l'ordre dans lequel ces métiers s'enchaînent. Nous préparons les supports avant de penser aux finitions, et nous vérifions chaque étape avant de la recouvrir.",
  engagements: [
    { titre: "Un prix expliqué", texte: "Chaque devis détaille les travaux poste par poste. Rien ne s'ajoute sans votre accord écrit." },
    { titre: "Un seul interlocuteur", texte: "La personne qui visite votre logement est celle qui suit le chantier jusqu'au bout." },
    { titre: "Un chantier propre", texte: "Sols protégés, outils rangés, gravats évacués. Votre maison reste un lieu de vie." },
    { titre: "Un planning tenu à jour", texte: "Vous connaissez les étapes à l'avance, et vous êtes prévenu si l'une d'elles bouge." },
  ],
  telephone: TELEPHONE_PROVISOIRE,
  email: EMAIL_PROVISOIRE,
  adresse: "",
  code_postal: "77500",
  ville: "Chelles",
  horaires: [
    { jour: "Lundi au vendredi", heures: "8 h – 18 h" },
    { jour: "Samedi", heures: "Sur rendez-vous" },
    { jour: "Dimanche", heures: "Fermé" },
  ],
  logo: null,
  photos_accueil: ["/images/accueil-2.jpg", "/images/accueil-4.jpg", "/images/accueil-1.jpg", "/images/accueil-3.jpg"],
  photo_presentation: "/images/real-sejour-2.jpg",
  photo_a_propos: "/images/atelier.jpg",
  legal: {
    forme_juridique: "",
    capital: "",
    siret: "",
    immatriculation: "",
    tva_intra: "",
    responsable: "",
    assureur: "",
    assurance_police: "",
    assurance_zone: "",
    mediateur: "",
    hebergeur: "",
  },
};

export const PARAMETRES_FACTURATION: ParametresFacturation = {
  prefixe_devis: "D",
  prefixe_facture: "F",
  validite_devis_jours: 30,
  echeance_jours: 30,
  regime_tva: "normal",
  tva_defaut: 10,
  acompte_defaut: 30,
  iban: "",
  bic: "",
  conditions_devis:
    "Acompte de 30 % à la commande, situations selon l'avancement, solde à la réception des travaux. Tout travail supplémentaire fait l'objet d'un avenant signé avant exécution.",
  conditions_facture: "Paiement par virement ou chèque à l'ordre de Rénovation LF. Pas d'escompte pour paiement anticipé.",
  mention_tva_reduite:
    "Le client certifie que les travaux portent sur un logement achevé depuis plus de deux ans, affecté à l'habitation, et qu'ils remplissent les conditions d'application du taux réduit de TVA.",
  penalites:
    "En cas de retard de paiement, des pénalités égales à trois fois le taux d'intérêt légal sont exigibles. Pour un client professionnel, une indemnité forfaitaire de 40 € pour frais de recouvrement s'y ajoute.",
  gestion_dechets:
    "Déchets de chantier : tri, enlèvement et dépôt en point de collecte autorisé assurés par l'entreprise (quantité estimée, coût et point de collecte à préciser).",
};

const p = (
  n: number,
  slug: string,
  titre: string,
  icone: string,
  photo: string,
  resume: string,
  description: string,
  points: string[],
): Prestation => ({
  id: `a0000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  slug,
  titre,
  icone,
  photo: `/images/${photo}.jpg`,
  resume,
  description,
  points,
  ordre: n,
  actif: true,
});

export const PRESTATIONS: Prestation[] = [
  p(1, "renovation-complete", "Rénovation complète", "maison", "renovation-complete",
    "Maison ou appartement, de la démolition aux finitions, avec un seul interlocuteur.",
    "Quand plusieurs corps de métier interviennent, c'est la coordination qui fait la différence. Nous établissons un planning unique, nous enchaînons les étapes dans le bon ordre et nous vous tenons au courant de l'avancement.",
    ["Visite et état des lieux du logement", "Dépose et évacuation des anciens équipements", "Coordination de tous les corps de métier", "Finitions et nettoyage de fin de chantier"]),
  p(2, "maconnerie", "Maçonnerie", "briques", "maconnerie",
    "Murs, ouvertures, dalles, reprises : les bases solides de votre projet.",
    "Créer une ouverture, monter un mur, couler une dalle ou reprendre une fissure : nous évaluons d'abord la structure existante. Si un mur est porteur, l'avis d'un bureau d'études est demandé avant de commencer.",
    ["Montage de murs et de murets", "Création et agrandissement d'ouvertures", "Dalles, chapes et seuils", "Reprise de fissures et rejointoiement"]),
  p(3, "peinture", "Peinture intérieure et extérieure", "rouleau", "peinture",
    "Des murs, plafonds et boiseries nets, après une vraie préparation des supports.",
    "Une belle peinture se joue avant le premier coup de rouleau. Nous rebouchons, ponçons et appliquons la sous-couche adaptée, puis nous choisissons avec vous la teinte et le niveau de brillance selon la pièce.",
    ["Préparation, enduit et ponçage", "Murs, plafonds et boiseries", "Volets, portails et boiseries extérieures", "Conseil sur les teintes et finitions"]),
  p(4, "plomberie", "Plomberie", "goutte", "plomberie",
    "Création ou remplacement des réseaux d'eau et pose des équipements sanitaires.",
    "Déplacement d'une arrivée d'eau, remplacement d'anciennes canalisations, pose de sanitaires : les réseaux sont testés sous pression avant d'être refermés.",
    ["Alimentation et évacuation", "Lavabos, douches, baignoires et WC", "Robinetterie et chauffe-eau", "Recherche et réparation de fuites"]),
  p(5, "electricite", "Électricité", "eclair", "electricite",
    "Remise à neuf d'une installation vieillissante, du tableau jusqu'aux prises.",
    "Une ancienne installation peut manquer de prises ou de protections. Nous faisons le point pièce par pièce, puis nous rénovons le tableau, les circuits et l'éclairage selon vos usages.",
    ["Remplacement du tableau électrique", "Nouveaux circuits, prises et interrupteurs", "Éclairage intérieur et extérieur", "Réseau, volets roulants et VMC"]),
  p(6, "carrelage", "Carrelage", "carreaux", "carrelage",
    "Sols et murs carrelés, du petit format au grand carreau.",
    "Planéité du support, étanchéité dans les pièces humides, calepinage des coupes : ces réglages se font avant la pose et évitent les carreaux qui sonnent creux.",
    ["Sols et murs intérieurs", "Faïence de cuisine et de salle de bains", "Terrasses et balcons", "Dépose de l'ancien carrelage et ragréage"]),
  p(7, "parquet-et-sols", "Parquet et revêtements de sol", "lames", "parquet",
    "Parquet massif, contrecollé, stratifié ou vinyle : le sol adapté à chaque pièce.",
    "Nous vérifions l'humidité et la planéité du support, puis nous vous aidons à choisir entre pose collée, flottante ou clouée. Un ancien parquet peut souvent être poncé et remis en état.",
    ["Parquet massif et contrecollé", "Stratifié et sols vinyles", "Ponçage, vitrification ou huilage", "Plinthes, seuils et barres de finition"]),
  p(8, "salle-de-bains", "Création et rénovation de salles de bains", "bain", "salle-de-bains",
    "Plomberie, étanchéité, carrelage, meuble : une salle de bains livrée prête à l'usage.",
    "Douche de plain-pied, baignoire remplacée, rangements bien pensés : nous dessinons l'agencement avec vous et réalisons l'ensemble des travaux, sans que vous ayez à coordonner plusieurs artisans.",
    ["Douche à l'italienne et baignoire", "Étanchéité sous carrelage", "Meubles, miroirs et éclairage", "Aménagement pour l'accessibilité"]),
  p(9, "cuisine", "Installation de cuisines", "cuisine", "cuisine",
    "Préparation de la pièce, pose des meubles et raccordements.",
    "Que la cuisine soit déjà commandée ou encore à l'état d'idée, nous préparons les murs, les sols et les réseaux, nous posons les meubles d'aplomb et nous raccordons les appareils.",
    ["Pose de meubles et de plans de travail", "Arrivées d'eau et alimentations électriques", "Crédence et éclairage", "Ouverture sur le séjour"]),
  p(10, "isolation", "Isolation", "couches", "isolation",
    "Combles, murs et planchers : plus de confort en hiver comme en été.",
    "Nous repérons d'abord par où la chaleur s'échappe et comment le logement est ventilé. L'isolant et son épaisseur sont ensuite choisis selon la place disponible et votre budget.",
    ["Combles perdus et aménagés", "Isolation des murs par l'intérieur", "Planchers et plafonds de sous-sol", "Isolation acoustique entre les pièces"]),
  p(11, "platrerie-et-cloisons", "Plâtrerie et cloisons", "cloison", "platrerie",
    "Créer une chambre, redresser un mur, abaisser un plafond.",
    "Cloisons, doublages et faux plafonds redessinent un logement sans toucher à sa structure. Les bandes sont poncées avec soin pour un mur prêt à peindre.",
    ["Cloisons en plaques de plâtre", "Faux plafonds et doublages", "Bandes, enduits et ratissage", "Niches, coffrages et rangements intégrés"]),
  p(12, "menuiserie", "Menuiserie", "porte", "menuiserie",
    "Portes, fenêtres, escaliers et rangements ajustés sur mesure.",
    "Dans l'ancien, les murs sont rarement droits. Nous prenons les cotes sur place et ajustons chaque élément pour que les portes ferment bien et que les placards tombent juste.",
    ["Portes intérieures et blocs-portes", "Fenêtres et volets", "Placards et bibliothèques sur mesure", "Habillage d'escalier et parquet d'étage"]),
  p(13, "ravalement-de-facade", "Ravalement de façade", "facade", "facade",
    "Nettoyage, réparation et protection de vos murs extérieurs.",
    "Un ravalement protège la maison autant qu'il l'embellit. Nous traitons fissures et enduits abîmés avant la finition, et nous vous indiquons les démarches à faire auprès de la mairie.",
    ["Nettoyage et traitement des mousses", "Réparation des fissures et des enduits", "Enduit, peinture ou pierre apparente", "Appuis de fenêtre et soubassements"]),
  p(14, "amenagement-exterieur", "Aménagement extérieur", "arbre", "exterieur",
    "Terrasses, allées, murets et clôtures pour profiter du dehors.",
    "Nous préparons le terrain, prévoyons l'écoulement de l'eau et choisissons des matériaux qui vieilliront bien : dalles, pavés, bois ou carrelage extérieur.",
    ["Terrasses et allées", "Murets, clôtures et portails", "Pergolas et abris", "Évacuation des eaux de pluie"]),
];

const r = (n: number, x: Omit<Realisation, "id" | "ordre" | "illustratif" | "publie">): Realisation => ({
  id: `b0000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  ordre: n,
  illustratif: true,
  publie: true,
  ...x,
});
const img = (nom: string, legende: string) => ({ src: `/images/${nom}.jpg`, legende });

/** Les quatre premiers sont de vrais chantiers. Les exemples d'ambiance qui suivent n'en sont pas, et le site l'indique. */
export const REALISATIONS: Realisation[] = [
  { ...r(3, { titre: "Double douche à l'italienne", categorie: "Salle de bains", ville: "", annee: "",
    description: "Création d'une grande douche à deux colonnes : cloisons en plaques hydrofuges, niche encastrée, arrivées d'eau et évacuation au sol, puis carrelage grand format effet marbre noir et robinetterie dorée.",
    photos: [img("chantier-douche-4", "Après : la douche avec ses deux colonnes dorées"), img("chantier-douche-1", "Avant : plaques hydrofuges et niche en place"), img("chantier-douche-2", "Pendant : joints, arrivées d'eau et évacuation au sol"), img("chantier-douche-3", "Pendant : carrelage effet marbre noir posé")],
    avant: "/images/chantier-douche-avant.jpg", apres: "/images/chantier-douche-apres.jpg" }), ordre: -3, illustratif: false },
  { ...r(6, { titre: "Escalier habillé de carrelage", categorie: "Rénovation complète", ville: "", annee: "",
    description: "Reprise d'un escalier en béton brut : marches et contremarches en carrelage effet marbre blanc, profilés dorés sur les nez de marche, sol assorti et claustra en bois côté séjour.",
    photos: [img("chantier-escalier-4", "Après : l'escalier et son claustra vus du séjour"), img("chantier-escalier-3", "Marches carrelées et profilés dorés"), img("chantier-escalier-2", "Marches et sol en carrelage effet marbre blanc"), img("chantier-escalier-1", "Avant : escalier en béton brut, zone étayée")],
    avant: "/images/chantier-escalier-avant.jpg", apres: "/images/chantier-escalier-apres.jpg" }), ordre: -2, illustratif: false },
  { ...r(4, { titre: "Placard sur mesure toute la largeur", categorie: "Menuiserie", ville: "", annee: "",
    description: "Fabrication et pose de rangements du sol au plafond : colonne centrale à portes, caissons hauts et deux niches laissées libres de chaque côté.",
    photos: [img("chantier-placard-2", "Façades posées sur toute la largeur"), img("chantier-placard-1", "Pendant : montage des caissons")],
    avant: "/images/chantier-placard-avant.jpg", apres: "/images/chantier-placard-apres.jpg" }), ordre: -1, illustratif: false },
  { ...r(5, { titre: "Grand sol effet marbre noir", categorie: "Carrelage", ville: "", annee: "",
    description: "Pose d'un carrelage grand format effet marbre noir dans une vaste pièce ouverte sur le jardin, avec des croisillons autonivelants pour un sol bien plan.",
    photos: [img("chantier-sol-1", "Pose en cours, croisillons autonivelants en place")], avant: null, apres: null }), ordre: 0, illustratif: false },
  r(1, { titre: "Cuisine familiale repensée", categorie: "Cuisine", ville: "", annee: "",
    description: "Exemple de transformation : les anciens meubles laissent place à des façades claires, à un îlot central et à un éclairage au-dessus des zones de préparation.",
    photos: [img("real-cuisine-2", "Façades claires et îlot"), img("real-cuisine-avant", "Avant : meubles d'origine")],
    avant: "/images/real-cuisine-avant.jpg", apres: "/images/real-cuisine-2.jpg" }),
  r(2, { titre: "Combles transformés en pièce de vie", categorie: "Combles et isolation", ville: "", annee: "",
    description: "Exemple d'aménagement : isolation sous rampants, plâtrerie, fenêtre de toit et parquet pour gagner une vraie pièce sous le toit.",
    photos: [img("real-combles", "Parquet posé et murs peints"), img("isolation", "Avant : support en attente de finition")],
    avant: "/images/isolation.jpg", apres: "/images/real-combles.jpg" }),
  r(7, { titre: "Façade enduit et brique", categorie: "Façade", ville: "", annee: "",
    description: "Exemple de ravalement : enduit clair à l'étage, briques nettoyées et menuiseries repeintes.",
    photos: [img("facade", "Enduit et brique"), img("accueil-4", "Façade en brique")], avant: null, apres: null }),
  r(8, { titre: "Terrasse en bois", categorie: "Extérieur", ville: "", annee: "",
    description: "Exemple d'aménagement : platelage bois, garde-corps et coin repas à l'abri des regards.",
    photos: [img("real-terrasse", "Platelage et garde-corps"), img("exterieur", "Pergola et coin repas")], avant: null, apres: null }),
];

export const CONTENU_DEFAUT: ContenuSite = {
  parametres: PARAMETRES_SITE,
  prestations: PRESTATIONS,
  realisations: REALISATIONS,
};

export const ETAPES = [
  { titre: "Vous nous parlez du projet", texte: "Un appel ou le formulaire suffit. Des photos nous aident à préparer la visite." },
  { titre: "Nous venons sur place", texte: "On mesure, on vérifie l'état des supports et on discute des solutions possibles." },
  { titre: "Vous recevez un devis détaillé", texte: "Travaux, quantités, prix et délais sont écrits noir sur blanc. Vous prenez le temps de décider." },
  { titre: "Le chantier avance", texte: "Les étapes s'enchaînent selon le planning, avec des points réguliers et des photos." },
  { titre: "On vérifie tout ensemble", texte: "À la réception, nous faisons le tour des travaux avec vous et corrigeons ce qui doit l'être." },
];
