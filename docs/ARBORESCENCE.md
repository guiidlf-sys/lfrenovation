# Arborescence

```
app/                     pages et routes (Next.js)
  (site)/                site public : accueil, prestations, réalisations, entreprise, contact, compte et espace client, pages légales
  pro/                   espace pro, protégé côté serveur
  connexion/             connexion et nouveau mot de passe
  api/demandes/          réception du formulaire et des fichiers
  api/revalider/         mise à jour du site après une modification
  auth/callback/         retour du lien « mot de passe oublié »
components/
  site/                  éléments du site public
  client/                compte, espace client et vidéo de présentation
  pro/                   écrans de l'espace pro, un fichier par rubrique
  ui/                    logo, icônes, photos, fenêtres, messagerie, dépôt de fichiers
lib/
  calculs.ts             totaux, TVA, acomptes, avoirs, statuts
  pdf.ts, csv.ts         documents PDF et exports Excel
  sauvegarde.ts          export ZIP complet
  contenu-defaut.ts      textes, prestations et réalisations de départ
  demo-data.ts           données fictives de la démonstration
  store/                 accès aux données : version Supabase et version démonstration
  supabase/              connexion à Supabase
supabase/migrations/     schéma, sécurité et contenu de départ
public/                  photos, icônes, fichiers de l'application installable
scripts/                 création du compte, icônes, contenu de départ
tests/                   tests automatiques
apercu/                  aperçu autonome, sans serveur (facultatif)
docs/                    documentation
proxy.ts                 premier contrôle d'accès à l'espace pro
```
