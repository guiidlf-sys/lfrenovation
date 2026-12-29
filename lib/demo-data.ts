import type { Base, LigneDocument, Devis, Facture, Client } from "./types";
import { calculerTotaux, lignesAcompte } from "./calculs";
import { ajouterJours, aujourdhui } from "./format";
import { PRESTATIONS, REALISATIONS } from "./contenu-defaut";

/** Données fictives de la démonstration. Elles ne sont jamais envoyées à Supabase. */
export function donneesDemo(): Base {
  const j = (n: number) => ajouterJours(aujourdhui(), n);
  const creation = (n: number) => `${j(n)}T09:00:00.000Z`;
  const uid = (prefixe: string, n: number) => `${prefixe}0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const l = (designation: string, quantite: number, unite: string, prix: number, tva = 10): LigneDocument => ({
    id: crypto.randomUUID(), type: "ligne", designation, quantite, unite, prix, tva });
  const t = (designation: string): LigneDocument => ({
    id: crypto.randomUUID(), type: "titre", designation, quantite: 0, unite: "", prix: 0, tva: 0 });

  const client = (n: number, prenom: string, nom: string, adresse: string, code_postal: string, ville: string, plus: Partial<Client> = {}): Client => ({
    id: uid("c", n), type: "particulier", nom, prenom, societe: "", siret: "",
    telephone: `06 39 98 ${String(10 + n)} ${String(20 + n)}`, email: `${prenom.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}@exemple.fr`,
    adresse, code_postal, ville, notes: "", created_at: creation(-200 + n * 10), ...plus });
  const clients = [
    client(1, "Claire", "Démonstration", "12 rue de l'Exemple", "77500", "Chelles", { notes: "Préfère être appelée après 18 h. Portail bleu, sonner deux fois." }),
    client(2, "Marc", "Fictif", "4 allée du Test", "77400", "Lagny-sur-Marne"),
    client(3, "Nadia", "Essai", "27 avenue du Modèle", "93160", "Noisy-le-Grand", { notes: "Appartement au 3e étage sans ascenseur." }),
    client(4, "Paul", "Spécimen", "8 impasse Témoin", "77360", "Vaires-sur-Marne"),
    client(5, "Inès", "Gabarit", "31 rue du Prototype", "94360", "Bry-sur-Marne"),
    client(6, "Luc", "Maquette", "2 place de l'Échantillon", "77500", "Chelles", { type: "professionnel", societe: "Boutique Maquette (fictif)" }),
  ];

  const chantiers: Base["chantiers"] = [
    { id: uid("d", 1), nom: "Rénovation cuisine – Claire D.", client_id: clients[0].id, adresse: "12 rue de l'Exemple, 77500 Chelles", date_debut: j(-9), date_fin: j(12), budget: 14500, statut: "en_cours",
      taches: ["Dépose de l'ancienne cuisine", "Plomberie et électricité", "Enduits et peinture", "Pose du carrelage", "Pose des meubles", "Raccordements et finitions"].map((texte, i) => ({ id: crypto.randomUUID(), texte, fait: i < 3 })),
      photos: [{ id: crypto.randomUUID(), path: "/images/real-cuisine-avant.jpg", phase: "avant", nom: "Cuisine d'origine" }], notes: "Livraison des meubles à confirmer avec le fournisseur.", created_at: creation(-30) },
    { id: uid("d", 2), nom: "Combles – Marc F.", client_id: clients[1].id, adresse: "4 allée du Test, 77400 Lagny-sur-Marne", date_debut: j(-3), date_fin: j(25), budget: 18900, statut: "en_cours",
      taches: ["Isolation sous rampants", "Pose des plaques", "Bandes et enduits", "Parquet", "Peinture"].map((texte, i) => ({ id: crypto.randomUUID(), texte, fait: i < 1 })),
      photos: [{ id: crypto.randomUUID(), path: "/images/isolation.jpg", phase: "avant", nom: "Combles bruts" }], notes: "", created_at: creation(-24) },
    { id: uid("d", 3), nom: "Façade – Paul S.", client_id: clients[3].id, adresse: "8 impasse Témoin, 77360 Vaires-sur-Marne", date_debut: j(18), date_fin: j(39), budget: 11200, statut: "a_venir",
      taches: ["Échafaudage", "Nettoyage", "Reprise des fissures", "Enduit de finition"].map((texte) => ({ id: crypto.randomUUID(), texte, fait: false })), photos: [], notes: "Déclaration en mairie à vérifier.", created_at: creation(-12) },
    { id: uid("d", 4), nom: "Salle de bains – Nadia E.", client_id: clients[2].id, adresse: "27 avenue du Modèle, 93160 Noisy-le-Grand", date_debut: j(-95), date_fin: j(-72), budget: 9800, statut: "termine",
      taches: ["Dépose", "Étanchéité", "Carrelage", "Pose des équipements"].map((texte) => ({ id: crypto.randomUUID(), texte, fait: true })),
      photos: [{ id: crypto.randomUUID(), path: "/images/real-sdb-avant.jpg", phase: "avant", nom: "Avant" }, { id: crypto.randomUUID(), path: "/images/real-sdb-2.jpg", phase: "apres", nom: "Après" }], notes: "", created_at: creation(-110) },
  ];

  const annee = (d: string) => d.slice(0, 4);
  const compteur: Record<string, number> = {};
  const numero = (pref: string, date: string) => {
    const cle = `${pref}-${annee(date)}`;
    compteur[cle] = (compteur[cle] ?? 0) + 1;
    return `${cle}-${String(compteur[cle]).padStart(4, "0")}`;
  };
  const devis = (n: number, client_id: string, objet: string, jour: number, statut: Devis["statut"], lignes: LigneDocument[], plus: Partial<Devis> = {}): Devis => {
    const { total_ht, total_tva, total_ttc } = calculerTotaux(lignes);
    const c = clients.find((x) => x.id === client_id)!;
    return { id: uid("e", n), numero: numero("D", j(jour)), source: "cree", fichier: null, client_id, chantier_id: null, objet,
      adresse_chantier: `${c.adresse}, ${c.code_postal} ${c.ville}`, date_emission: j(jour), date_validite: j(jour + 30), date_travaux: null, duree_travaux: "",
      date_reponse: statut === "accepte" || statut === "refuse" ? j(jour + 7) : null, statut, lignes, total_ht, total_tva, total_ttc,
      notes: "", conditions: "Acompte de 30 % à la commande, solde à la réception des travaux.", created_at: creation(jour), ...plus };
  };
  const lSdb = [t("Démolition"), l("Dépose des équipements et du carrelage", 1, "forfait", 850), t("Travaux"), l("Étanchéité sous carrelage", 14, "m²", 48), l("Fourniture et pose de carrelage mural", 22, "m²", 85), l("Douche, receveur et paroi", 1, "u", 2150), l("Meuble vasque et robinetterie", 1, "u", 1480), l("Plomberie et raccordements", 1, "forfait", 1750)];
  const lCuisine = [l("Dépose de la cuisine existante", 1, "forfait", 780), l("Modification des réseaux d'eau et d'électricité", 1, "forfait", 2450), l("Enduits et peinture", 42, "m²", 34), l("Carrelage de sol", 16, "m²", 92), l("Pose des meubles et du plan de travail", 1, "forfait", 3200), l("Meubles de cuisine (fourniture)", 1, "lot", 3900, 20)];
  const lCombles = [l("Isolation sous rampants", 54, "m²", 62, 5.5), l("Plaques de plâtre, bandes et enduits", 78, "m²", 58), l("Parquet contrecollé, fourni et posé", 38, "m²", 79), l("Peinture", 92, "m²", 26)];
  const lFacade = [l("Échafaudage", 1, "forfait", 1900), l("Nettoyage et traitement", 120, "m²", 14), l("Reprise des fissures", 18, "ml", 45), l("Enduit de finition", 120, "m²", 52)];
  const D = [
    devis(1, clients[2].id, "Rénovation de la salle de bains", -118, "accepte", lSdb, { chantier_id: chantiers[3].id }),
    devis(2, clients[4].id, "Peinture du séjour et de l'entrée", -88, "refuse", [l("Préparation et peinture des murs", 68, "m²", 29), l("Peinture des plafonds", 31, "m²", 27)]),
    devis(3, clients[5].id, "Remplacement du sol de la boutique", -64, "accepte", [l("Ragréage", 45, "m²", 22, 20), l("Sol vinyle professionnel, fourni et posé", 45, "m²", 64, 20)]),
    devis(4, clients[4].id, "Création d'une cloison et d'un placard", -46, "envoye", [l("Cloison isolée", 11, "m²", 78), l("Placard sur mesure", 1, "u", 1650)]),
    devis(5, clients[0].id, "Rénovation de la cuisine", -34, "accepte", lCuisine, { chantier_id: chantiers[0].id }),
    devis(6, clients[1].id, "Aménagement des combles", -27, "accepte", lCombles, { chantier_id: chantiers[1].id }),
    devis(7, clients[3].id, "Ravalement de la façade", -14, "accepte", lFacade, { chantier_id: chantiers[2].id }),
    devis(8, clients[0].id, "Terrasse en dalles", -8, "en_attente", [l("Terrassement et préparation", 32, "m²", 38), l("Dalles sur plots, fournies et posées", 32, "m²", 94)]),
    devis(9, clients[4].id, "Mise à neuf du tableau électrique", -4, "envoye", [l("Tableau électrique complet", 1, "u", 1350), l("Mise à la terre", 1, "forfait", 420)]),
    devis(10, clients[2].id, "Parquet des chambres", -1, "brouillon", [l("Dépose de la moquette", 28, "m²", 9), l("Parquet stratifié, fourni et posé", 28, "m²", 46)]),
  ];

  const facture = (n: number, d: Devis, type: Facture["type"], jour: number, lignes: LigneDocument[], statut: Facture["statut"] = "emise"): Facture => {
    const { total_ht, total_tva, total_ttc } = calculerTotaux(lignes);
    const c = clients.find((x) => x.id === d.client_id)!;
    return { id: uid("f", n), numero: statut === "brouillon" ? null : numero("F", j(jour)), type, client_id: d.client_id, devis_id: d.id, chantier_id: d.chantier_id, avoir_de: null, objet: d.objet,
      adresse_chantier: d.adresse_chantier, date_emission: j(jour), date_echeance: j(jour + 30), date_prestation: null, statut, lignes, total_ht, total_tva, total_ttc, notes: "",
      conditions: "Paiement par virement ou chèque.", client_fige: statut === "brouillon" ? null : { ...c }, derniere_relance: null, created_at: creation(jour) };
  };
  const F = [
    facture(1, D[0], "facture", -70, D[0].lignes.map((x) => ({ ...x }))),
    facture(2, D[2], "facture", -48, D[2].lignes.map((x) => ({ ...x }))),
    facture(3, D[4], "acompte", -26, lignesAcompte(D[4], 30)),
    facture(4, D[5], "acompte", -19, lignesAcompte(D[5], 30)),
    facture(5, D[6], "acompte", -6, lignesAcompte(D[6], 30), "brouillon"),
  ];
  const paiement = (n: number, f: Facture, montant: number, jour: number, moyen: string) => ({ id: uid("9", n), facture_id: f.id, montant, date: j(jour), moyen, note: "", created_at: creation(jour) });
  const paiements = [
    paiement(1, F[0], 3000, -66, "Chèque"),
    paiement(2, F[0], Math.round((F[0].total_ttc - 3000) * 100) / 100, -44, "Virement"),
    paiement(3, F[1], 2000, -40, "Virement"),
    paiement(4, F[2], F[2].total_ttc, -21, "Virement"),
  ];

  const ev = (n: number, titre: string, type: Base["evenements"][0]["type"], jour: number, h1: string, h2: string, c: Client | null, lieu = ""): Base["evenements"][0] => ({
    id: uid("8", n), titre, type, debut: h1 ? `${j(jour)}T${h1}` : j(jour), fin: h2 ? `${j(jour)}T${h2}` : j(jour), journee: !h1, client_id: c?.id ?? null, chantier_id: null, lieu, notes: "", statut: "confirme", motif: "", created_at: creation(-5) });
  const msg = (n: number, c: Client, auteur: "client" | "entreprise", texte: string, minutes: number, lu = true): Base["messages"][0] => {
    const d = new Date(Date.now() - minutes * 60e3).toISOString();
    return { id: uid("6", n), client_id: c.id, auteur, texte, fichiers: [], lu_at: lu ? d : null, created_at: d };
  };
  return {
    clients,
    chantiers,
    devis: D,
    factures: F,
    paiements,
    demandes: [
      { id: uid("7", 1), nom: "Exemple", prenom: "Sophie", telephone: "06 39 98 77 10", email: "sophie@exemple.fr", adresse: "15 rue Imaginaire, 77500 Chelles", type_travaux: "Création et rénovation de salles de bains", surface: "6 m²", budget: "5 000 à 10 000 €", description: "Nous voulons remplacer la baignoire par une douche de plain-pied et refaire le carrelage. La salle de bains est au rez-de-chaussée.", date_souhaitee: j(45), fichiers: [], statut: "nouvelle", client_id: null, created_at: new Date(Date.now() - 3 * 3600e3).toISOString() },
      { id: uid("7", 2), nom: "Prototype", prenom: "Karim", telephone: "06 39 98 77 11", email: "karim@exemple.fr", adresse: "3 rue Inventée, 77400 Lagny-sur-Marne", type_travaux: "Peinture intérieure et extérieure", surface: "80 m²", budget: "Moins de 5 000 €", description: "Repeindre un appartement de trois pièces avant emménagement. Murs en bon état.", date_souhaitee: j(20), fichiers: [], statut: "nouvelle", client_id: null, created_at: new Date(Date.now() - 27 * 3600e3).toISOString() },
      { id: uid("7", 3), nom: "Spécimen", prenom: "Paul", telephone: clients[3].telephone, email: clients[3].email, adresse: "8 impasse Témoin, 77360 Vaires-sur-Marne", type_travaux: "Ravalement de façade", surface: "120 m²", budget: "10 000 à 25 000 €", description: "Façade côté rue avec quelques fissures.", date_souhaitee: null, fichiers: [], statut: "traitee", client_id: clients[3].id, created_at: creation(-20) },
    ],
    evenements: [
      ev(1, "Visite pour devis – Sophie E.", "rdv_client", 1, "09:30", "10:30", null, "15 rue Imaginaire, Chelles"),
      ev(2, "Point de chantier cuisine", "visite", 2, "08:00", "09:00", clients[0], "12 rue de l'Exemple, Chelles"),
      ev(3, "Commander le parquet", "rappel", 3, "", "", null),
      ev(4, "Choix des enduits – Paul S.", "rdv_client", 6, "17:00", "18:00", clients[3], "8 impasse Témoin, Vaires-sur-Marne"),
      ev(5, "Contrôle isolation", "visite", 0, "14:00", "15:00", clients[1], "4 allée du Test, Lagny-sur-Marne"),
      { ...ev(6, "Rendez-vous avec Claire Démonstration", "rdv_client", 8, "14:00", "16:00", clients[0], "12 rue de l'Exemple, 77500 Chelles"), statut: "demande", motif: "Choisir la couleur de la crédence" },
    ],
    documents: [],
    messages: [
      msg(1, clients[0], "client", "Bonjour, à quelle heure arrivez-vous pour le point de chantier ?", 2900),
      msg(2, clients[0], "entreprise", "Bonjour Claire, nous serons là à 8 h. Prévoyez de libérer le plan de travail.", 2840),
      msg(3, clients[0], "client", "Parfait. J'hésite encore pour la crédence, on peut en parler sur place ?", 95, false),
    ],
    comptes_clients: [{ id: uid("5", 1), client_id: clients[0].id, visite_vue_at: creation(-60), created_at: creation(-60) }],
    prestations: structuredClone(PRESTATIONS),
    realisations: structuredClone(REALISATIONS),
  };
}
