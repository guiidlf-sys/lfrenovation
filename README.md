# Rénovation LF : site et espace pro

Site public de l'entreprise et logiciel de gestion (devis, factures, clients, chantiers, calendrier, demandes, messages, documents), avec un espace client. Utilisable sur ordinateur et téléphone.

Next.js 16, TypeScript, Tailwind CSS 4, Supabase (base de données, connexion, fichiers), jsPDF, FullCalendar, Recharts.

- [Mettre le site en ligne, étape par étape](docs/MISE-EN-LIGNE.md)
- [Schéma de la base et sécurité](docs/BASE-DE-DONNEES.md)
- [Arborescence du projet](docs/ARBORESCENCE.md)
- [Points légaux à vérifier avant usage réel](docs/CONFORMITE.md)

## Essayer sur son ordinateur

Il faut [Node.js](https://nodejs.org) 22 ou plus récent.

```bash
npm install
npm run dev
```

Ouvrez <http://localhost:3000>. Sans clés Supabase, le site démarre en **démonstration** : les données sont fictives et restent dans le navigateur. Tout le monde se connecte sur la page « Mon compte » ; le compte décide de l'espace ouvert. Espace pro : `demo@exemple.fr` / `demo1234`. Espace client déjà rempli : `claire@exemple.fr` / `demo1234`.

## Démonstration ou données réelles

| | Démonstration | Réel |
|---|---|---|
| Quand | `NEXT_PUBLIC_SUPABASE_URL` absent | clés Supabase remplies |
| Données | fictives (`lib/demo-data.ts`), dans le navigateur | base Supabase, communes à tous les appareils |
| Bandeau « Démonstration » | affiché | absent |

Les deux ne se mélangent jamais : la base réelle démarre sans aucun client, devis ni facture. Elle contient seulement les textes, les 14 prestations et 8 réalisations d'exemple, marquées « Exemple », à remplacer.

## Espace client

Il faut un compte pour envoyer une demande de devis. À la première connexion, une vidéo animée de 43 secondes présente l'espace ; on peut la passer et la revoir. Le client y trouve ses demandes, une messagerie avec photos, ses rendez-vous (il en propose, l'entreprise confirme), ses devis envoyés et ses factures en PDF.

La vidéo est dessinée par le site (`components/client/visite.tsx`) : textes, durées et scènes se modifient dans ce fichier. Elle n'a pas de son.

## Commandes

| Commande | Rôle |
|---|---|
| `npm run dev` | démarrer en développement |
| `npm run build` puis `npm start` | version de production |
| `npm test` | tests des calculs, de la facturation et du CSV |
| `npm run types` | vérification des types |
| `npm run admin:creer -- adresse@exemple.fr` | créer le compte de l'espace pro |
| `npm run seed:generer` | régénérer le contenu de départ depuis `lib/contenu-defaut.ts` |
| `npm run demo:apercu` | fabriquer l'aperçu autonome dans `apercu/dist` |

## Photos

Les photos `chantier-*` montrent un vrai chantier de l'entreprise. Les autres sont des illustrations sous licence CC BY 2.0. Les auteurs sont cités sur la page « Crédits photos » : gardez cette page tant que ces photos sont utilisées.
