# Clients

Schéma, service, routes API, hooks et page en cartes, branchés sur l'API réelle · 18/10/2026 · `features/clients/`, `database/drizzle/schemas/clients.ts`

## Décision

- **Client** = acheteur ou locataire de l'agence (table `clients`). Pas de compte de connexion :
  un client n'accède pas à l'application.
- Colonnes : `id` (texte, UUID), `lastName` et `firstName` (obligatoires), `phone` (facultatif,
  `null` en base), `gender` (enum `male` | `female`, **obligatoire**), `isDead` (booléen, `false`
  par défaut), `...timestamps`.
- **Suppression douce** : supprimer un client pose `deletedAt`. Les lectures filtrent les
  clients supprimés ; ils ne sont plus modifiables ni supprimables. Les ventes et locations
  futures qui les référencent restent lisibles.
- **`isDead`** : le personnage est décédé en RP, le client reste dans la base. Se bascule par
  une modification partielle (`update(id, { isDead: true })`).
- Service `ClientsServicesImpl` : `getById`, `collections` (liste), `create`, `update`,
  `delete`, `deleteMany`, `declareDeathMany`. Permissions `client:read` (lecture et liste), `client:create`,
  `client:update` (modification et déclaration de décès), `client:delete` (suppression simple et
  multiple). Chaque méthode contrôle
  la session et la permission **avant** de valider l'entrée.
- **Modification partielle** : seuls les champs envoyés changent, au moins un est exigé. Le
  schéma de modification ne porte aucune valeur par défaut, sinon un champ absent serait
  écrasé en base.
- **Téléphone** : saisi vide = pas de numéro (`null` en base) ; lu, il revient vide (`""`),
  jamais `null`, comme la fiche employé. Même format que les employés (`lib/phone.ts`).
- **Liste** (`collections`) : pagination (`page`, `pageSize` ≤ 100, 25 par défaut), tri
  (`lastName`, `firstName`, `createdAt`, `updatedAt` ; défaut `createdAt` décroissant),
  recherche texte et filtres `gender` / `isDead`. Résultat : `{ items, total, page, pageSize,
  pageCount }` (`Paginated<T>`, `core/params.ts`, réutilisable par les autres listes).
- **Recherche** : chaque mot doit se retrouver dans le prénom, le nom ou le téléphone, sans
  tenir compte de la casse ni de l'ordre (« dupont jean » = « jean dupont »). Le nom se compare
  aussi sans accents ni différence d'apostrophe (`personNameSearch`, cf. `pagination.md`,
  27/11/2026). Les jokers `%` et `_` saisis se cherchent littéralement.
- **Suppression d'un client** : `delete(id)` renvoie `Promise<void>` et lève `NotFound` si le
  client n'existe pas (ou plus).
- **Suppression multiple** : `deleteMany({ ids })`, 1 à 100 identifiants, doublons retirés. Le
  service rend compte client par client : `{ success: string[], fail: { id, reason }[] }`.
  Un identifiant inconnu ou déjà supprimé est en `fail` (« Client introuvable. ») sans empêcher
  la suppression des autres ; ça ne lève que pour une sélection vide ou un accès refusé. Les
  deux listes gardent l'ordre de la demande.
- **Déclaration de décès** (18/10/2026) : `declareDeathMany({ ids, isDead })`, permission
  `client:update`, même sélection que la suppression multiple (1 à 100 ids, doublons retirés) et
  même résultat `{ success, fail }`. `isDead: true` déclare le décès, `false` le retire ; l'état est
  obligatoire. Un client déjà dans l'état demandé est en `success` (poser l'état qu'il a déjà n'est
  pas un échec) ; un id inconnu ou supprimé est en `fail` (« Client introuvable. »). Route dédiée
  `POST /api/v1/clients/death` `{ ids, isDead }` (→ `200 { success, fail }`) : une action propre à
  la ressource est une sous-route de la collection, au pluriel pour plusieurs clients. Pas de route
  « un seul client » : un client est une sélection de un, et la fiche garde `PATCH { isDead }`.
  Repository : `setIsDeadMany(ids, isDead)` (une requête, vérifiée sur la base de dev).
- **Interface de la déclaration** : l'action **« Décès »** (icône tête de mort) de la barre de
  sélection, avant « Supprimer la sélection » (visible si `canUpdate`). Elle ouvre `DeclareDeathModal`
  (`ConfirmModalContent`, comme la référence : « Déclaration de décès », « N client(s) sélectionné(s) »,
  un interrupteur « État du décès » sur **OUI** par défaut avec sa pastille OUI / NON, « Annuler » et
  « Confirmer »). Sur NON, le décès est retiré. Le mode sélection est ouvert dès que l'on peut
  supprimer **ou** modifier. Toast : « Décès déclaré. » / « Décès retiré. », avertissement avec les
  raisons si une partie seulement a réussi. La fenêtre et l'action ne sont pas dans la maquette (à
  dessiner), ils suivent la référence fournie.

- **Accès par routes API + TanStack Query** (cf. `api-et-requetes.md`) : `GET /api/v1/clients`
  (liste), `GET` / `PATCH` / `DELETE /api/v1/client/[id]` (`DELETE` → `204`), `POST
  /api/v1/client`, `DELETE /api/v1/clients` `{ ids }` (→ `200 { success, fail }`), `POST
  /api/v1/clients/death` `{ ids, isDead }` (→ `200 { success, fail }`).
- **Hooks de la page** (`app/(private)/(gestions)/(agence)/clients/hooks/`) :
  `useFetchClientCollection(query?)`, `useFetchClient(id)`, `useClientMutation()` →
  `{ create, update, remove, removeMany, declareDeath }`. Chaque mutation invalide les lectures qu'elle touche
  et notifie par un toast de `@/lib/toaster` (textes : `constants/client.ts`). Une fiche
  supprimée est oubliée du cache, pas rechargée. `removeMany` : toast de réussite si tout est
  supprimé, d'erreur si rien ne l'est, d'avertissement (avec les raisons) entre les deux.
- **Liste en texte** : la query string arrive en texte ; le schéma de liste accepte les nombres
  et booléens typés comme leur écriture en texte (`page=2`, `isDead=false`) et refuse le reste
  (400).

- **Page Clients = « BO Clients V4 - Cards »** (`ntHuv`, relevé dans `maquette/decisions/bo-clients.md`),
  branche `feat/clients-page`. Barre d'outils : recherche, « Sélectionner », « Ajouter » (le seul
  bouton or plein). Cartes **horizontales**, trois par ligne : médaillon d'initiales (or, ou gris si
  décédé), « Prénom Nom », pastille Actif / Décédé, téléphone et « N contrats ». Pas de menu sur la
  carte. **Filtre d'état** (18/10/2026, absent de la maquette, à y dessiner) : un menu « Tous / Actif /
  Décédé » à droite de la recherche (`MenuSelect`, `?isDead=` : absent, `false`, `true`) ; il ramène à
  la page 1, vide la sélection et se combine avec la recherche ; sans résultat, « Aucun résultat » et
  « Effacer les filtres » (recherche et état). Pagination : « Éléments par page » (15, 30 ou 60) et « Page 1 sur N » avec
  première, précédente, suivante, dernière. Liste triée par date d'ajout, les plus récents d'abord (27/10/2026,
  auparavant par nom de A à Z) ; état dans l'URL (`page`,
  `pageSize`, `search`, `isDead`).
- **Une carte mène à la fiche** (`/clients/[id]`, cf. ci-dessous) ; « Modifier » et « Supprimer » un
  seul client sont sur la fiche. Sur la liste : « Ajouter » ouvre une fenêtre de formulaire,
  « Sélectionner » active le **mode sélection** (les cartes se cochent, « Annuler » en sort ; « Ajouter » est
  alors remplacé par « Tout sélectionner », qui coche la page affichée et devient « Tout désélectionner ») et la
  barre d'actions « Supprimer la sélection » ouvre une confirmation unique (un client ou
  plusieurs). Boutons masqués selon les permissions (`abilities`, calculé par `page.tsx`).
- **La sélection reste d'une page à l'autre** (27/11/2026, `hooks/use-paged-selection.ts`, même règle que les
  tableaux, cf. `data-table.md`) : changer de page ou de taille de page la garde, la barre donne le total ; la
  recherche et le filtre d'état la vident. « Tout sélectionner » ajoute la page affichée, « Tout désélectionner »
  ne retire qu'elle (la croix de la barre vide tout). Elle vit en mémoire : ouvrir une autre page la perd.
- **Les deux fenêtres passent par le `ModalProvider` de l'app** (cf. `modales.md`) : la page les
  ouvre avec `useModalController().open(…)`, sans état local. Formulaire : `ClientFormModal`
  (`FormModalContent` + `ClientForm`), en `lg`, sans fermeture par un clic à côté. Suppression :
  `DeleteClientsModal` (`ConfirmModalContent`, `tone="destructive"`), en `md` avec
  `role: "alertdialog"`. Les deux se verrouillent pendant l'envoi.
- **Nombre de contrats** : `Client.contractCount`, **facultatif**. Il viendra de la feature
  `transactions` ; absent, la carte ne parle pas de contrats. Les données fictives le fournissent.
- **Nombre de documents** (18/10/2026) : `Client.documentCount`, **facultatif** comme `contractCount`. Il
  viendra de la feature `storage/` (les fichiers d'un client) ; absent, la carte n'en parle pas. Le mock
  le fournit (Drake : 4, comme les quatre cartes de la maquette « Documents »). **La carte** a trois
  lignes (maquette `ntHuv`) : « Prénom Nom » et pastille, le **téléphone seul**, puis « N contrats •
  N documents » (icônes `file-text` et `folder`). Sous `sm`, tout s'empile et le « • » disparaît.
  **Depuis le 10/11/2026**, l'onglet Documents liste les vrais fichiers du client et le bouton or **« Ajouter un
  fichier »** (visible avec `client:update-documents`) ouvre la fenêtre d'ajout multiple : cf.
  `decisions/documents-des-clients.md`.
- **Fiche client = « BO Client Détail V4 - Bento »** (`G5XW7D`, relevée dans
  `maquette/decisions/bo-clients.md`), sur données fictives. À gauche la **carte profil** (médaillon
  de 96 px, nom, pastille, tuiles Nom / Prénom / Téléphone, « Modifier » et « Supprimer ») ; à droite
  les **onglets** Contrats et Documents (`?view=contracts|documents`), et sous Contrats une barre
  (recherche, type de contrat, tri par date de création, statut) et une **grille bento** de cartes de
  contrat (rangées alternant une carte large et une carte de 280 px), paginée (5, 10 ou 20 par page). « Modifier » ouvre
  `ClientFormModal` (avatar d'initiales dans l'en-tête), « Supprimer » `DeleteClientsModal` puis ramène
  à la liste ; boutons masqués selon `canUpdate` / `canDelete`. Un client introuvable affiche un
  message et le retour à la liste. Le **titre de la topbar est le nom du client**, avec « Fiche client »
  en sous-titre et le fil d'Ariane « Agence Immobilière › Clients › nom » (`usePageHeader`, cf.
  `layout-back-office.md`).
- **Contrats d'un client (branchés sur l'API réelle, 28/10/2026)** : un contrat est une **location ou
  vente** (`transactions`), lue par `GET /api/v1/client/[id]/transactions`
  (`TransactionsServicesImpl.collectionsByClient`, cf. `transactions.md`). **La fiche n'a plus de modèle
  à elle** (`ClientContract` est supprimé) : les cartes lisent la `Transaction` telle que l'API la rend.
  Carte : le **type du bien** (`property_types` : Appartement, Prestige Sud… ; une seule icône), le nom du bien,
  « Prénom Nom du vendeur • type de transaction » (le nom copié dans la marge : « Location LS »), le **total
  en dollars** (`$1 250`, `formatPrice` comme le tableau des locations et ventes), la date de création, puis
  « 2 clés · n° 5049 · Facture … » (le **nombre de clés** et le numéro, comme le récapitulatif de la vente).
  **Statuts** : les cinq de la base, mêmes mots que le tableau (En cours, Résilié, Perquisition, Disparition,
  Décès) ; seul « En cours » a la pastille or. Plus de « Prestige », « Signé », « En attente » ni « Annulé » :
  la base ne les connaît pas. Sans `transaction:read`, l'onglet dit « Contrats non accessibles » (rien n'est
  demandé à l'API) ; sans `property-type:read`, le menu des types ne propose que Locations et Ventes
  (`getClientDetailAbilities`, `clients.abilities.ts`).
  `mocks/client-contracts.mock.ts` (même résultat que la route, même validation) reste derrière
  `USE_CLIENTS_MOCK` : autant de contrats que le `contractCount` de la carte du client, sans hasard ; un
  contrat sur quatre est une vente. L'onglet Documents affiche un état vide (pas de stockage de fichiers).
- **État d'URL de la fiche** (`use-client-contracts-list.ts`) : `view` (`contracts` par défaut,
  `documents`), `kind` (`rental`, `sale` ou **l'identifiant d'un type de bien**, absent = tous ;
  `splitContractKind` le traduit en `commercialMode` ou `propertyTypeId` pour l'API), `status` (les cinq
  statuts : `ongoing|terminated|search|missing|deceased`, absent = tous ; une valeur inconnue est ignorée),
  `orderDirection` (`desc` par défaut = récents d'abord, `asc`), `page`, `pageSize`, `search`. Le
  paramètre s'appelait `onglet` (changé en `view`, 18/10/2026) ; les anciens liens `?onglet=…` sont
  ignorés. Changer d'onglet repart d'une liste neuve (ni filtre, ni recherche, tri par défaut) ;
  changer un filtre ou le tri ramène en page 1. Une recherche ou un statut sans résultat : « Aucun
  résultat » et « Effacer les filtres » (recherche, type et statut) ; un type seul sans contrat :
  l'état vide du type (« Aucune vente », ou « Aucun contrat de ce type » pour un type de bien). Un type
  de bien qui n'est plus dans la liste (lien périmé) s'écrit « ce type de bien », jamais son identifiant.
- **Menu « Type de contrat » = locations, ventes, puis les types de bien (28/10/2026)** : « Tous les types »,
  « Locations », « Ventes », puis chaque type de la table `property_types` dans l'ordre d'affichage
  (`position`, les dix du seed de la V1 : Appartement, Garage… Bureau, `useFetchPropertyTypeCollection`). Une
  seule valeur à la fois : on ne combine pas « Locations » et un type de bien dans l'interface (l'API, elle,
  accepte `commercialMode` et `propertyTypeId` ensemble). Le « Prestiges » de la maquette, qui n'existait pas dans
  le modèle, est remplacé par les vrais types (« Prestige Sud », « Prestige Nord »). Le filtre `propertyTypeId`
  et le nom du type dans `Transaction.property.type` ont été ajoutés à `transactions/`.
- **Page branchée sur l'API réelle (18/10/2026)** : `services/clients.api.ts` appelle les routes
  `/api/v1/client…` (`features/clients`, base PostgreSQL). Liste, fiche, **ajout**, modification et
  **suppression** (simple et multiple) passent tous par la base : la liste et la fiche devaient suivre
  l'ajout et la suppression, sans quoi un client créé n'apparaît pas et un client fictif ne se supprime
  pas (ses ids n'existent pas en base). Vérifié contre la base de dev (script jetable sur les
  repositories) : création (id UUID, téléphone `null`), recherche, suppression douce simple et
  multiple (un id inconnu ou déjà supprimé n'est pas compté), suppressions filtrées des lectures.
- **Mock conservé** : `mocks/clients.mock.ts` (40 clients, mêmes schémas de validation et mêmes
  erreurs que l'API) reste pour travailler sans base et pour les tests. `USE_CLIENTS_MOCK` vient de
  `NEXT_PUBLIC_USE_CLIENTS_MOCK=true` (absent : API réelle) ; `vitest.setup.ts` le pose, sauf
  `clients-api.test.ts`, qui vise la voie réseau. Supprimer `mocks/` et les `if` d'`api.ts` demandera
  de réécrire les tests de la page sur un `fetch` simulé.
- **Vue `clients_with_counts` : les compteurs de la carte (28/10/2026)** : les lectures de `clients/`
  (`findById`, `findPage`) passent par la **vue** `clients_with_counts`
  (`database/drizzle/schemas/clients-with-counts.ts`, migration `0020`), qui renvoie `id`, `firstName`,
  `lastName`, `phone`, `gender`, `isDead`, `contractCount`, `documentCount`, `createdAt`, `updatedAt`
  (`gender` s'ajoute à la liste demandée : `Client.gender` est obligatoire et la liste se filtre dessus).
  Vue simple, **pas matérialisée** (un contrat qui vient d'être enregistré compte tout de suite). Elle exclut
  les clients supprimés en douce (les lectures ne filtrent plus `deletedAt`). `contractCount` = les
  `transactions` du client sans les supprimées, **tous statuts confondus** : c'est le total de la fiche sans
  filtre, donc la carte et la fiche disent la même chose. La jointure sur un `GROUP BY` agrège toute la table
  `transactions` à chaque page de la liste : négligeable à l'échelle d'une agence (index
  `transactions_client_idx`) ; si elle grossit beaucoup, une sous-requête corrélée limitée à la page sera
  moins chère. **Pas de passage par `TransactionsServicesImpl`** (il importe déjà `ClientsServicesImpl` :
  l'inverse ferait un import circulaire) : la vue est lue comme les tables que `transactions` joint déjà.
  `create` et `update` relisent le client par la vue (`loadClient`) pour renvoyer ses compteurs. Vérifiée sur
  une base jetable (compteurs, client supprimé, contrat supprimé, recherche, filtres, pagination), pas par un
  test automatique : les tests des dépôts sont simulés.
- **Documents** (10/11/2026) : `documentCount` compte les lignes non supprimées de `client_documents` (`decisions/documents-des-clients.md`).
  Avant, c'était une constante 0 « provisoire ». Pas de tri par nombre de contrats pour l'instant
  (`CLIENT_SORT_FIELDS` inchangé) : la colonne existe, il suffit de l'ajouter à la liste de tri.
- **Animations d'apparition (Motion)** : entrée en cascade de la page (`Reveal`), de chaque carte
  (fondu + glissement décalé), des champs du formulaire.

## Pourquoi

- Genre obligatoire : même règle que pour les employés (il ne se devine jamais). Déduit de la
  liste de champs fournie, qui ne précisait pas la nullabilité du genre : à confirmer.
- Enum `client_gender` distincte de `employee_gender` : les deux concepts peuvent diverger.
- Suppression douce : règle du projet (`deletedAt`) et historique des ventes à conserver.
- `deleteMany` rend compte client par client plutôt que « tout ou rien » : une sélection cochée
  dans un tableau peut être périmée si un collègue a déjà supprimé l'un des clients, et
  l'utilisateur doit savoir lesquels n'ont pas été supprimés. La forme `{ success, fail }`
  laissera aussi une règle métier future (« client lié à une vente ») refuser un client avec sa
  raison, sans changer la réponse.

## Règles

- Les pages et routes API passent par `@/features/clients/services` uniquement.
- Le formulaire de création reprend `createClientSchema` (`features/clients/dto/schema.ts`),
  celui de modification `updateClientSchema` : une seule source de vérité client / serveur.
- Une action sur un client autorisé s'applique à tous les clients (pas de scope de propriété).

## Où dans le code

- `database/drizzle/schemas/clients.ts` ; migration `0005_clients.sql`.
- `features/clients/` (`dto`, `entities`, `repositories`, `services.ts`, `tests`).
- `app/api/v1/(clients)/` : `clients/route.ts`, `client/route.ts`, `client/[id]/route.ts`, `tests/`.
- `app/(private)/(gestions)/(agence)/clients/` : `page.tsx`, `components/` (`card/`, `form/`,
  `modal/`, `selection-actions/`), `hooks/`, `services/` (`clients.api.ts`, `clients.queries.ts`,
  `clients.utils.ts`, `clients.abilities.ts` pour les droits côté serveur), `mocks/`, `types/`,
  `tests/`. Textes : `constants/client.ts`.
- `app/(private)/(gestions)/(agence)/clients/[id]/` : la fiche (`page.tsx`, `components/` avec `card/`
  et les onglets, `hooks/`, `services/client-contracts.*`, `mocks/client-contracts.mock.ts`,
  `types/contract.ts`, `tests/`). Textes : `constants/client-contract.ts`.
- Partagé : `components/shared/Inputs/search-field.tsx`, `components/shared/Inputs/menu-select.tsx` (le menu des barres d'outils : filtre d'état de la liste, type, tri et statut de la fiche) et `components/shared/ListStates/` (erreur et
  vide des listes, aussi utilisés par la fiche), `components/shared/DashboardLayout/` (`usePageHeader`), `components/shared/pagination/`, `components/shared/selection-action-bar/`,
  `components/shared/Modals/` (cf. `modales.md`), `hooks/use-paged-selection.ts`,
  `hooks/use-debounced-value.ts` (promu depuis « Mon profil »), `hooks/use-modal-controller.ts`,
  `hooks/use-modal-lock.ts`, `constants/list.ts`, `constants/modal.ts`.
- `features/roles/entities/permissions.ts` : ressource `client`.
- `core/params.ts` : `paginationSchema`, `integerParam`, `booleanParam`, `Paginated`,
  `paginatedSchema`, `toPaginated`. `lib/phone.ts` : format du téléphone, partagé avec
  `employees`. `lib/query-string.ts`, `lib/http-error-message.ts` : sérialisation de la query,
  message d'erreur montrable.

## Points ouverts

- **Rôle Patron déjà seedé** : `seedDefaults` ne touche pas un rôle existant, donc un Patron
  créé avant cette feature n'a pas `client:*` (l'Admin les reçoit d'office). À cocher depuis la
  page Rôles & permissions, ou à resynchroniser.
- **Permissions non validées** : les actions `client:*` sont des propositions, comme les autres
  ressources hors comptes et employés.
- **Journal d'audit** : création, modification et suppression ne sont pas encore tracées
  (la feature `audit/` n'a ni table ni repositories).
- **Suppression d'un client lié à des ventes** : à trancher quand `transactions` existera
  (refuser avec une `reason` dans `fail` / un `Conflict`, ou conserver le lien vers un client
  supprimé comme pour un compte archivé).
- **Doublons** : aucune unicité (téléphone, nom + prénom) pour l'instant.
- **Fiche client : onglets Contrats / Documents (maquette et app, 18/10/2026).** Avant : Locations,
  Ventes, Mandat perquisition, Prestige. Sous Contrats, à côté de la recherche : trois menus, **type de
  contrat** (Tous, Locations, Ventes, Prestiges), **tri par date de création** et **statut** (Tous, En
  cours, Terminé, Annulé). Documents reprend la vue fichiers (`o4kbD`). **Écart de la maquette depuis le
  28/10/2026** : le type « Prestiges » devient les types de bien de la base et les statuts sont les cinq de
  `transactions` (cf. plus haut) ; la maquette (`Pencil`) est à mettre à jour.
- **Fiche client** : le client et ses **contrats** viennent de la base (`GET /api/v1/client/[id]/transactions`) ;
  les **documents** viennent de la base depuis le 10/11/2026 (`GET /api/v1/client/[id]/documents`, cf. `documents-des-clients.md`). La
  maquette mêle une « Vente » à l'onglet Locations et compte 4 cartes pour un client de « 3 contrats »
  (choix de l'app : l'onglet filtre sur le type, le nombre suit la liste, cf. `bo-clients.md`). Le
  montant s'affiche en dollars (`$1 250`) et le nombre de clés avec le numéro de la clé (demandé le 28/10/2026 ;
  la maquette n'en montrait pas).
- **Mode sélection : l'app s'écarte de la maquette.** La frame « Sélection active » (`VzbTt`) existe :
  une barre de sélection dans le flux (« 2 clients sélectionnés », Exporter / Supprimer / Annuler), des
  cases à gauche des cartes, « Sélectionner » en or léger. L'app a une `ActionBar` flottante et un
  « Annuler » dans la barre d'outils (déduits quand la frame n'avait pas été vue). À aligner :
  relevé dans `maquette/decisions/bo-clients.md`.
- **Ordre des cartes** : celui de la maquette n'est pas alphabétique ; la liste trie par nom.
- **Origine du nombre de contrats** : à brancher sur `transactions` (ventes + locations du client).
- **Sécurité des routes** : seules les permissions du service protègent les routes ; `proxy.ts`
  ne couvre que `/dashboard/*`, pas `/api/v1/*`. Sans session ni permission, le service répond
  401 / 403.
