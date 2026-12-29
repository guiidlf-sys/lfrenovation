# Mettre le site en ligne

Comptez trois comptes : GitHub (le code), Supabase (les données) et Netlify (le site). Vérifiez les tarifs et conditions du moment : l'offre gratuite de Netlify a une limite mensuelle, au-delà de laquelle le site est mis en pause jusqu'au mois suivant, et celle de Supabase met en pause les projets inactifs.

## 1. Supabase : la base de données

1. Créez un projet sur [supabase.com](https://supabase.com), dans une région de l'Union européenne (Paris ou Francfort). Conservez le mot de passe de la base.
2. Ouvrez **SQL Editor**, collez le contenu de `supabase/migrations/20260101000000_schema.sql`, puis **Run**.
3. Faites de même avec `supabase/migrations/20260101000100_contenu_depart.sql`.
4. Faites de même avec `supabase/migrations/20260201000000_espace_client.sql`, puis `20261229000000_demande_connectee.sql`.
5. Dans **Authentication > Sign In / Providers**, laissez **Allow new users to sign up** activé (les clients créent leur compte) et activez **Confirm email**. Cette confirmation est importante : elle prouve l'adresse avant de montrer à un client les documents déjà enregistrés à son nom.
6. Au même endroit, réglez la longueur minimale des mots de passe à 8 caractères ou plus.
7. Dans **Authentication > URL Configuration**, indiquez l'adresse du site dans **Site URL**, et ajoutez `https://votre-domaine.fr/auth/callback**` dans **Redirect URLs**.
8. Dans **Project Settings > API**, relevez l'adresse du projet, la clé publique et la clé secrète.

Les e-mails de confirmation de compte et de mot de passe oublié partent de Supabase. **Son service intégré n'est pas prévu pour de vrais clients** : il est très limité. Configurez un SMTP dans **Authentication > Emails** avant d'ouvrir le site, puis collez-y les modèles en français de `supabase/modeles-emails/` : `confirmation.html` dans **Confirm signup**, `mot-de-passe.html` dans **Reset password**.

## 2. Le compte de l'espace pro

Sur votre ordinateur :

```bash
cp .env.example .env.local    # puis remplissez les quatre lignes
npm install
npm run admin:creer -- son.adresse@exemple.fr
```

La commande affiche un mot de passe provisoire, à changer dans **Paramètres > Mot de passe**.

## 3. Netlify : le site

`netlify.toml` contient déjà les réglages et les deux valeurs publiques de Supabase. Si vous changez de projet Supabase, modifiez-les dans ce fichier.

1. Sur [app.netlify.com/start](https://app.netlify.com/start), connectez-vous avec GitHub et choisissez le dépôt.
2. N'ajoutez aucune variable d'environnement. Le site n'utilise pas la clé secrète de Supabase : ne la mettez pas dans Netlify.
3. Lancez le déploiement. L'adresse gratuite se termine par `.netlify.app`.
4. Plus tard, avec un nom de domaine : ajoutez-le dans Netlify, puis changez l'adresse dans Supabase (**URL Configuration**).

Chaque envoi sur la branche `main` met le site à jour et consomme une partie du quota gratuit : regroupez les modifications.

**Autre possibilité, Vercel** : le projet y fonctionne aussi, avec les trois premières variables de `.env.example`. Son offre gratuite est réservée à un usage non commercial : il faut l'offre payante pour une entreprise.

## 4. Avant d'ouvrir au public

1. Connectez-vous et suivez la liste **Paramètres > À vérifier**.
2. Relisez les textes et les engagements avec le dirigeant.
3. Remplacez les réalisations d'exemple par de vrais chantiers, ou masquez-les.
4. Créez un compte client d'essai avec une autre adresse : vérifiez l'e-mail reçu, la vidéo, une demande avec photo, un message et un rendez-vous. Supprimez ensuite cette fiche client.
5. Faites relire un devis et une facture par le comptable (voir `CONFORMITE.md`).
6. Déclarez le site dans [Google Search Console](https://search.google.com/search-console) et envoyez `/sitemap.xml`. La fiche Google Business Profile de l'entreprise compte aussi beaucoup pour les recherches à Chelles.

## Sur le téléphone

Ouvrez l'espace pro, puis **Installer sur l'écran d'accueil**. Sur iPhone, dans Safari : Partager, puis Sur l'écran d'accueil. Une connexion internet reste nécessaire pour consulter et enregistrer les données.

## Sauvegardes

- **Paramètres > Sauvegarde** télécharge un ZIP : tableaux CSV pour Excel, données complètes en JSON, documents et photos. À faire chaque mois et à garder ailleurs que sur l'ordinateur.
- Les offres payantes de Supabase ajoutent des sauvegardes quotidiennes de la base. Elles ne couvrent pas les fichiers déposés, que le ZIP contient.
- Le ZIP sert d'archive. Il n'y a pas de bouton pour le recharger : une restauration se fait depuis Supabase ou par un développeur.
