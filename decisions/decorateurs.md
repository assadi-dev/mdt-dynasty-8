# Décorateurs

Schéma, service, routes API (logique métier seule, pas encore de page) · 31/10/2026 · `features/decorators/`,
`database/drizzle/schemas/decorators.ts`, `app/api/v1/(decorators)/`

## Décision

- **Décorateur** = décorateur d'intérieur avec qui l'agence travaille (table `decorators`, migration
  `0021_decorators`). Pas de compte de connexion. Données reprises de la V1 : `firstName` et `lastName`
  (**seuls obligatoires**), `phone`, `email` (adresse du jeu, en minuscules), `experience`, `averageCreationTime`
  (texte libre, « Quelques heures / Jours »), `decorationType` (texte libre), `photoId` (FK `medias`, facultative,
  `set null`), `...timestamps`. Les textes vides sont `null` en base et reviennent `""` (jamais `null`), comme les
  clients.
- **Expérience** : **texte libre** (60 caractères au plus), comme dans la V1 (« Amateur »), vide = non renseignée
  (31/10/2026 ; une liste fermée Débutant / Amateur / Confirmé / Expert avait d'abord été proposée, puis écartée).
  Pas de filtre par expérience : elle se trouve par la recherche.
- **Email** facultatif, vide = pas d'email : la V1 forçait la saisie de « x ». Un email mal formé est refusé.
- **Liste publique** : `collections` (`GET /api/v1/decorators`) ne demande **ni session ni permission** — une page
  publique des décorateurs viendra dans le catalogue, et le back-office lit la même route. Le reste est réservé :
  `getById` (`decorator:read`), `create`, `update`, `updatePhoto` (`decorator:update-photo`), `delete` /
  `deleteMany` (`decorator:delete`). La liste rend **tous les champs** (téléphone et email compris : ce sont les
  coordonnées RP qu'un visiteur doit voir pour contacter le décorateur).
- **Liste** : pagination commune (`createCollectionQuerySchema`), tri `lastName` / `firstName` / `createdAt` /
  `updatedAt` (défaut `createdAt` décroissant), recherche dans prénom, nom, téléphone, email, expérience et type de
  décoration ; pas de filtre.
- **Photo** : `photoId` est un média déjà envoyé (route d'envoi des photos) ; il doit exister et être une
  **image** (`BadRequest` sinon). Facultative à la création (la dernière étape du formulaire l'est). Elle se change
  ou se retire par sa propre action, `PATCH /api/v1/decorator/[id]/photo { photoId | null }`
  (`decorator:update-photo`) ; l'ancienne photo est supprimée du stockage au mieux (un échec n'annule pas la mise à
  jour), comme pour les employés. `photoUrl` vaut `/api/v1/media?key=…` (`toMediaUrl`), `null` sans photo. Le fichier est rangé dans
  **`photos/decorators/{timestamp}.{ext}`** (`S3_STORAGE_PREFIXES.decoratorPictures`, envoyé par
  `uploadDecoratorPhotoApi`) ; les biens ont `photos/properties/`.
- **Photo lisible sans compte** : la photo d'un décorateur non supprimé est un média **public**
  (`DecoratorsServicesImpl.isPublicPhoto`, appelé par `isPublicMedia` de `features/medias/services.ts`), sinon la
  page publique n'afficherait pas les portraits.
- **Suppression douce** (`deletedAt`) ; la photo d'un décorateur supprimé redevient privée. Suppression multiple :
  `{ success, fail }`, un id inconnu ou déjà supprimé en `fail` (« Décorateur introuvable. »).

## Routes

| Méthode | Route | Accès |
|---|---|---|
| GET | `/api/v1/decorators?page&pageSize&search&orderBy&orderDirection` | **public** |
| DELETE | `/api/v1/decorators` `{ ids }` | `decorator:delete` |
| POST | `/api/v1/decorator` | `decorator:create` |
| GET / PATCH / DELETE | `/api/v1/decorator/[id]` | `decorator:read` / `update` / `delete` |
| PATCH | `/api/v1/decorator/[id]/photo` `{ photoId }` | `decorator:update-photo` |

## Correction liée : médias publics (31/10/2026)

`MediasServices.getFileByKey` **ne contrôlait plus l'accès** : `isPublicMedia` était défini mais jamais appelé,
si bien que **tout fichier** (photos des employés comprises) se lisait sans compte par `/api/v1/media?key=`, à
l'inverse de ce que disent `decisions/medias.md` et les tests (3 tests en échec sur `a9fddcc`). Le contrôle est
rétabli : sans session, une clé inconnue ou un fichier non public lève `UnauthenticatedError` (401), avant toute
lecture du stockage.

## Page du back-office, en trois étapes (31/10/2026)

Demandé dans cet ordre, avec un point de validation après chacune :

1. **Affichage, données fictives** — fait : `app/(private)/dashboard/(entreprise)/decorators/` (tableau `DataTable`,
   panneau de détail `?decorator=<id>`, recherche, tri, colonnes ; « Temps de création » et « Modifié le » masquées
   par défaut). `services/decorators.api.ts` ne lit que `mocks/decorators.mock.ts` (portraits dans
   `public/mocks/decorators/`). `DetailSection` / `DetailField` passent dans `components/shared/DetailPanel/`
   (partagés avec Employés ; copie et texte sur plusieurs lignes facultatifs).
2. **Appels aux routes API et hooks métier** — fait : `services/decorators.api.ts` appelle
   `/api/v1/decorator(s)` (lecture, création, modification, photo, suppression d'un ou de plusieurs ; réponses
   validées par les schémas de la feature ; mock par `NEXT_PUBLIC_USE_DECORATORS_MOCK=true`, qui reprend la même
   forme, écritures comprises). `useDecoratorMutation` regroupe `create`, `update` (champs, sans la photo),
   `updatePhoto`, `remove` et `removeMany` (invalidation et toasts comme Employés ; `create`/`update`/`updatePhoto`
   attendent le formulaire). `getDecoratorAbilities` (`decorator:create|update|update-photo|delete`, serveur
   seulement) est lu par `page.tsx`. **Suppression** : une seule confirmation (`DeleteDecoratorsModal`) pour le
   menu « ⋮ » de la ligne, le pied du panneau (« Supprimer le décorateur », qui ferme ensuite le panneau) et la
   barre de la sélection ; sans `decorator:delete`, ni cases, ni menu, ni pied. La table `decorators` doit exister
   en base : `pnpm db:migrate` (migration `0021`).
3. **Formulaire** — fait : une seule fenêtre en trois étapes pour l'ajout et la modification (`DecoratorFormModal`
   → `DecoratorForm`, `useDecoratorForm`) ; **« Changer la photo »** a sa propre fenêtre (`ChangeDecoratorPhotoModal`).
   - Étapes (pastilles `FormStepper`, passé dans `components/shared/Stepper/` : Employés s'en sert aussi, et
     `useFormSteps`) : 1. nom, prénom, téléphone (préfixe `555-` verrouillé, facultatif), email (facultatif) ;
     2. expérience, temps de création moyen, type de décoration (textes libres) ; 3. photo, facultative. Le schéma est
     celui de la feature : `decoratorFormSchema` (la création sans `photoId`, téléphone sans préfixe).
   - **Ajout** : la photo choisie est recadrée puis **envoyée d'abord**, la fiche est créée avec son `photoId` en une
     requête (un envoi refusé ne crée rien, la fenêtre reste ouverte).
   - **Modification** : le formulaire part de la fiche, toutes les pastilles sont cliquables, le dernier bouton est
     « Enregistrer ». Seuls les champs modifiés partent (`PATCH /decorator/[id]`), puis la photo si elle a changé
     (envoi puis `PATCH /decorator/[id]/photo`, ou `photoId: null` pour la retirer) ; un seul toast (`update` de
     `useDecoratorMutation`). Rien n'a changé : la fenêtre se ferme sans requête. Sans `decorator:update` les champs
     sont en lecture seule, sans `decorator:update-photo` l'étape photo l'est.
   - **Boutons** : « Ajouter un décorateur » (seul bouton or plein), menu « ⋮ » (« Changer la photo », « Modifier »,
     puis « Supprimer » en dernier), pastille « Changer la photo » sur le portrait du panneau, « Modifier la fiche »
     au-dessus de « Supprimer le décorateur » en pied de panneau.
   - **Recadrage** : `react-advanced-cropper`, en brique partagée (`usePhotoCropper`, `PhotoCropperField`, aperçu
     en direct), prête pour Employés et « Mon profil » — cf. `recadrage-photo.md`.
   - La fenêtre fait 600 px et défile sur un écran court (`DECORATOR_FORM_MODAL`) : l'étape photo, avec son
     recadrage, est la plus haute. `TextareaField` accepte maintenant une aide (`hint`), comme `InputField`.

## À faire

- Brancher le recadrage sur la page Employés et « Mon profil » (`recadrage-photo.md`).
- La page publique des décorateurs (catalogue).
- `pnpm db:migrate` pour créer la table en local.
