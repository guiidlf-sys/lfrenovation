# Base de données

La gestion est définie dans `supabase/migrations/20260101000000_schema.sql`, l'espace client dans `20260201000000_espace_client.sql`, l'envoi des demandes de devis dans `20261229000000_demande_connectee.sql`.

```mermaid
erDiagram
  auth_users ||--o| profils : "compte autorisé"
  auth_users ||--o| comptes_clients : "compte client"
  clients ||--o| comptes_clients : ""
  clients ||--o{ messages : ""
  clients ||--o{ demandes : ""
  clients ||--o{ chantiers : ""
  clients ||--o{ devis : ""
  clients ||--o{ factures : ""
  clients ||--o{ evenements : ""
  clients ||--o{ documents : ""
  chantiers ||--o{ devis : ""
  chantiers ||--o{ factures : ""
  chantiers ||--o{ evenements : ""
  chantiers ||--o{ documents : ""
  devis ||--o{ factures : "acompte, solde"
  factures ||--o{ paiements : ""
  factures ||--o| factures : "avoir"
```

| Table | Contenu |
|---|---|
| `profils` | comptes ayant accès à l'espace pro |
| `parametres` | `site` (public) et `facturation` (privé) |
| `prestations`, `realisations` | contenu du site |
| `clients`, `demandes` | fichier client et demandes du formulaire |
| `devis`, `factures`, `paiements` | lignes en JSON, totaux recalculés par la base |
| `chantiers` | dates, budget, tâches et photos avant, pendant, après |
| `evenements` | calendrier. Les échéances et dates de chantier s'y ajoutent à l'affichage |
| `documents` | fichiers classés |
| `comptes_clients` | lien entre un compte de connexion et sa fiche client |
| `messages` | échanges avec les clients, avec leurs pièces jointes |
| `compteurs`, `envois_demandes` | numérotation et limite d'envois, inaccessibles depuis le site |

## Sécurité

1. **Trois contrôles** pour l'espace pro : `proxy.ts`, puis `app/pro/layout.tsx` côté serveur, puis les règles RLS de la base. Même en contournant le site, un visiteur ou un client ne lit pas les données de gestion.
2. **RLS sur toutes les tables.** Seul un compte `admin` de `profils` lit et écrit. Personne ne peut s'attribuer ce rôle depuis le site.
3. **Public** : seulement les prestations actives, les réalisations publiées et `parametres.site`.
4. **Fichiers** : l'espace `prive` ne s'ouvre qu'avec des liens temporaires. L'espace `public` contient les photos du site. Types limités, 15 Mo maximum.
5. **Demande de devis** : réservée aux clients connectés, vérifiée côté serveur, piège à robots, nombre d'envois limité par adresse. L'adresse IP n'est conservée que sous forme d'empreinte.

## Ce que voit un client

Un client n'a accès à aucune table de gestion. La fonction `mon_espace()` lui renvoie ses seules données, sans les brouillons, les notes internes ni le titre des rendez-vous. Ses écritures passent aussi par des fonctions contrôlées (`envoyer_message`, `demander_rdv`).

- À l'inscription, le compte retrouve la fiche client qui porte la même adresse e-mail, seulement si cette adresse a été confirmée par le lien reçu. Sinon une nouvelle fiche est créée, et l'entreprise peut les réunir depuis la fiche client.
- Il ne dépose des fichiers que dans son dossier de messages, et n'ouvre que les pièces jointes de ses échanges.
- Un message envoyé ne se modifie pas. Limites : 40 messages par heure, 60 fichiers par jour, trois rendez-vous en attente.

## Règles de facturation tenues par la base

- Les totaux sont recalculés à l'enregistrement, même si le navigateur envoie autre chose.
- Le numéro est attribué à l'émission, sans trou ni doublon, même en cas d'émissions simultanées.
- Une facture émise ne se modifie pas et ne se supprime pas : on l'annule par un avoir.
- Un paiement ne peut pas dépasser le reste dû.
- Un client qui a une facture émise ne peut pas être supprimé.
