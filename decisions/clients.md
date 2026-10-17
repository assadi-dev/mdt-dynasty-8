# Clients

Schéma, service, routes API, hooks et page en cartes (sur données fictives) en place · 17/10/2026 · `features/clients/`, `database/drizzle/schemas/clients.ts`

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
  `delete`, `deleteMany`. Permissions `client:read` (lecture et liste), `client:create`,
  `client:update`, `client:delete` (suppression simple et multiple). Chaque méthode contrôle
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
  tenir compte de la casse ni de l'ordre (« dupont jean » = « jean dupont »). Les jokers `%`
  et `_` saisis se cherchent littéralement.
- **Suppression d'un client** : `delete(id)` renvoie `Promise<void>` et lève `NotFound` si le
  client n'existe pas (ou plus).
- **Suppression multiple** : `deleteMany({ ids })`, 1 à 100 identifiants, doublons retirés. Le
  service rend compte client par client : `{ success: string[], fail: { id, reason }[] }`.
  Un identifiant inconnu ou déjà supprimé est en `fail` (« Client introuvable. ») sans empêcher
  la suppression des autres ; ça ne lève que pour une sélection vide ou un accès refusé. Les
  deux listes gardent l'ordre de la demande.

- **Accès par routes API + TanStack Query** (cf. `api-et-requetes.md`) : `GET /api/v1/clients`
  (liste), `GET` / `PATCH` / `DELETE /api/v1/client/[id]` (`DELETE` → `204`), `POST
  /api/v1/client`, `DELETE /api/v1/clients` `{ ids }` (→ `200 { success, fail }`).
- **Hooks de la page** (`app/(private)/(gestions)/(agence)/clients/hooks/`) :
  `useFetchClientCollection(query?)`, `useFetchClient(id)`, `useClientMutation()` →
  `{ create, update, remove, removeMany }`. Chaque mutation invalide les lectures qu'elle touche
  et notifie par un toast de `@/lib/toaster` (textes : `constants/client.ts`). Une fiche
  supprimée est oubliée du cache, pas rechargée. `removeMany` : toast de réussite si tout est
  supprimé, d'erreur si rien ne l'est, d'avertissement (avec les raisons) entre les deux.
- **Liste en texte** : la query string arrive en texte ; le schéma de liste accepte les nombres
  et booléens typés comme leur écriture en texte (`page=2`, `isDead=false`) et refuse le reste
  (400).

- **Page Clients = « BO Clients V4 - Cards »** (`ntHuv`, relevé dans `maquette/decisions/bo-clients.md`),
  branche `feat/clients-page`. Barre d'outils : recherche, « Sélectionner », « Ajouter » (le seul
  bouton or plein). Cartes **horizontales**, trois par ligne : médaillon d'initiales (or, ou gris si
  décédé), « Prénom Nom », pastille Actif / Décédé, téléphone et « N contrats ». Pas de menu ni de
  filtres sur la liste. Pagination : « Éléments par page » (15, 30 ou 60) et « Page 1 sur N » avec
  première, précédente, suivante, dernière. Liste triée par nom de A à Z ; état dans l'URL (`page`,
  `pageSize`, `search`).
- **Une carte mène à la fiche** (`/clients/[id]`) ; « Modifier » et « Supprimer » un seul client
  sont sur la fiche (maquette `o4kbD`). Sur la liste : « Ajouter » ouvre une fenêtre de formulaire,
  « Sélectionner » active le **mode sélection** (les cartes se cochent, « Annuler » en sort) et la
  barre d'actions « Supprimer la sélection » ouvre une confirmation unique (un client ou
  plusieurs). Boutons masqués selon les permissions (`abilities`, calculé par `page.tsx`).
- **Les deux fenêtres passent par le `ModalProvider` de l'app** (cf. `modales.md`) : la page les
  ouvre avec `useModalController().open(…)`, sans état local. Formulaire : `ClientFormModal`
  (`FormModalContent` + `ClientForm`), en `lg`, sans fermeture par un clic à côté. Suppression :
  `DeleteClientsModal` (`ConfirmModalContent`, `tone="destructive"`), en `md` avec
  `role: "alertdialog"`. Les deux se verrouillent pendant l'envoi.
- **Nombre de contrats** : `Client.contractCount`, **facultatif**. Il viendra de la feature
  `sale-locations` ; absent, la carte ne parle pas de contrats. Les données fictives le fournissent.
- **Données fictives pour l'instant** : `mocks/clients.mock.ts` (37 clients, mêmes schémas de
  validation et mêmes erreurs que l'API) est appelé par `services/clients.api.ts` tant que
  `USE_CLIENTS_MOCK` est à `true`. Les hooks, les composants et les tests de la page ne le savent
  pas. Brancher l'API : mettre le drapeau à `false`, vérifier la page, puis supprimer `mocks/` et
  les `if` d'`api.ts`.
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
  `clients.utils.ts`), `mocks/`, `types/`, `tests/`. Textes : `constants/client.ts`.
- Partagé : `components/shared/pagination/`, `components/shared/selection-action-bar/`,
  `components/shared/Modals/` (cf. `modales.md`), `hooks/use-selection.ts`,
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
- **Suppression d'un client lié à des ventes** : à trancher quand `sale-locations` existera
  (refuser avec une `reason` dans `fail` / un `Conflict`, ou conserver le lien vers un client
  supprimé comme pour un compte archivé).
- **Doublons** : aucune unicité (téléphone, nom + prénom) pour l'instant.
- **Fiche client** (`/clients/[id]`) : à faire d'après la vue **bento** (`G5XW7D`, relevée) — toujours le gabarit vide. Elle porte « Modifier » et
  « Supprimer » (formulaire et confirmation déjà prêts : `ClientForm` gère la modification,
  `DeleteClientsModal` reçoit une liste), les onglets Locations / Ventes / Mandat perquisition /
  Prestige. Tant qu'elle n'existe pas, on ne peut modifier ni supprimer un seul client
  qu'en le cochant (suppression) : la modification n'a pas d'accès.
- **Mode sélection : l'app s'écarte de la maquette.** La frame « Sélection active » (`VzbTt`) existe :
  une barre de sélection dans le flux (« 2 clients sélectionnés », Exporter / Supprimer / Annuler), des
  cases à gauche des cartes, « Sélectionner » en or léger. L'app a une `ActionBar` flottante et un
  « Annuler » dans la barre d'outils (déduits quand la frame n'avait pas été vue). À aligner :
  relevé dans `maquette/decisions/bo-clients.md`.
- **Ordre des cartes** : celui de la maquette n'est pas alphabétique ; la liste trie par nom.
- **Origine du nombre de contrats** : à brancher sur `sale-locations` (ventes + locations du client).
- **Sécurité des routes** : seules les permissions du service protègent les routes ; `proxy.ts`
  ne couvre que `/dashboard/*`, pas `/api/v1/*`. Sans session ni permission, le service répond
  401 / 403.
