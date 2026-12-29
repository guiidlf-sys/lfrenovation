# À vérifier avant usage réel

Ce document aide à préparer la discussion avec le comptable. Il ne remplace pas son avis. Points relus en décembre 2026.

## 1. Facturation électronique

Depuis le 1er septembre 2026, toute entreprise assujettie à la TVA doit pouvoir **recevoir** des factures électroniques. Au 1er septembre 2027, les PME, TPE et micro-entreprises devront aussi en **émettre** entre professionnels, et transmettre les données des ventes aux particuliers (e-reporting). Cela passe par une plateforme agréée.

**Ce logiciel produit des PDF classiques, pas des factures électroniques, et n'est relié à aucune plateforme.**
Source : [Service Public Entreprendre](https://entreprendre.service-public.gouv.fr/actualites/A18953?lang=fr)

## 2. Règles anti-fraude à la TVA

Une entreprise assujettie à la TVA qui enregistre dans un logiciel les paiements de clients particuliers peut devoir présenter un certificat, ou une attestation de l'éditeur (article 286, I, 3° bis du CGI). **Ce logiciel n'a ni l'un ni l'autre**, et l'administration n'admet pas l'auto-attestation. Le comptable doit dire si l'entreprise est concernée. En attendant, gardez la facturation officielle dans un outil conforme et utilisez celui-ci pour les devis, les chantiers et le suivi.
Sources : [economie.gouv.fr](https://www.economie.gouv.fr/entreprises/professionnels-logiciels-caisse), [BOFiP](https://bofip.impots.gouv.fr/bofip/15035-PGP.html)

## 3. TVA

- Régime : TVA normale ou franchise en base (réglage dans Paramètres > Devis et factures).
- Taux de 10 % et 5,5 % : selon le logement et les travaux. Depuis février 2025, une mention certifiée par le client sur le devis ou la facture remplace l'attestation. Faites valider le texte proposé. ([Service Public](https://entreprendre.service-public.gouv.fr/actualites/A18088?profil=tout), [CAPEB](https://www.capeb.fr/actualites/quelle-mention-tva-a-taux-reduit))
- Sous-traitance : l'autoliquidation n'est pas gérée automatiquement. Il faudrait une ligne à 0 % et une mention validée.

## 4. Mentions à compléter ou à relire

- [ ] Forme juridique, SIRET, immatriculation, capital éventuel, numéro de TVA
- [ ] Assurance décennale : assureur, contrat, zone couverte
- [ ] Médiateur de la consommation
- [ ] Délais de paiement, pénalités de retard, indemnité de 40 € pour les professionnels
- [ ] Déchets de chantier : quantité, coût et point de collecte sur chaque devis
- [ ] Droit de rétractation de 14 jours pour un contrat signé chez un particulier : information et formulaire à joindre. **Le logiciel ne le fait pas.**
- [ ] Adresse de livraison ou du chantier si elle diffère, date de la prestation
- [ ] Page Mentions légales : dirigeant et hébergeur

## 5. Numérotation et conservation

- Si des factures ont déjà été émises cette année avec un autre outil, choisissez un préfixe différent.
- Les factures se conservent dix ans.

## 6. Données personnelles

- Relisez la page Confidentialité, notamment les durées de conservation.
- Les clients peuvent demander la suppression de leur compte : supprimez la fiche client, puis l'utilisateur dans Supabase (**Authentication > Users**). Les factures émises doivent être conservées.
- La réponse « j'accepte » dans la messagerie n'est pas une signature électronique : faites signer le devis.
- Demandez l'accord du client avant de publier des photos de son logement.
- Ne partagez pas le compte : créez-en un par personne.
