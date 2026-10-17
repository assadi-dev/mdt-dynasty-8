# Clients

Schéma, repositories et service en place, page Clients à faire · 17/10/2026 · `features/clients/`, `database/drizzle/schemas/clients.ts`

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
- **Suppression multiple** : `deleteMany({ ids })`, 1 à 100 identifiants, doublons retirés.
  Un identifiant inconnu ou déjà supprimé est ignoré ; le service renvoie `deletedCount`, le
  nombre de clients réellement supprimés (suppression idempotente, pas d'erreur si une
  sélection est périmée). La suppression simple, elle, lève `NotFound` si le client n'existe pas.

## Pourquoi

- Genre obligatoire : même règle que pour les employés (il ne se devine jamais). Déduit de la
  liste de champs fournie, qui ne précisait pas la nullabilité du genre : à confirmer.
- Enum `client_gender` distincte de `employee_gender` : les deux concepts peuvent diverger.
- Suppression douce : règle du projet (`deletedAt`) et historique des ventes à conserver.
- `deleteMany` tolérant plutôt qu'« tout ou rien » : une sélection cochée dans un tableau peut
  être périmée si un collègue a déjà supprimé l'un des clients.

## Règles

- Les pages et routes API passent par `@/features/clients/services` uniquement.
- Le formulaire de création reprend `createClientSchema` (`features/clients/dto/schema.ts`),
  celui de modification `updateClientSchema` : une seule source de vérité client / serveur.
- Une action sur un client autorisé s'applique à tous les clients (pas de scope de propriété).

## Où dans le code

- `database/drizzle/schemas/clients.ts` ; migration `0005_clients.sql`.
- `features/clients/` (`dto`, `entities`, `repositories`, `services.ts`, `tests`).
- `features/roles/entities/permissions.ts` : ressource `client`.
- `core/params.ts` : `paginationSchema`, `Paginated`, `toPaginated`. `lib/phone.ts` : format du
  téléphone, partagé avec `employees`.

## Points ouverts

- **Rôle Patron déjà seedé** : `seedDefaults` ne touche pas un rôle existant, donc un Patron
  créé avant cette feature n'a pas `client:*` (l'Admin les reçoit d'office). À cocher depuis la
  page Rôles & permissions, ou à resynchroniser.
- **Permissions non validées** : les actions `client:*` sont des propositions, comme les autres
  ressources hors comptes et employés.
- **Journal d'audit** : création, modification et suppression ne sont pas encore tracées
  (la feature `audit/` n'a ni table ni repositories).
- **Suppression d'un client lié à des ventes** : à trancher quand `sale-locations` existera
  (refuser, ou conserver le lien vers un client supprimé comme pour un compte archivé).
- **Doublons** : aucune unicité (téléphone, nom + prénom) pour l'instant.
- Pages (liste, fiche, modals) et routes API : à faire.
