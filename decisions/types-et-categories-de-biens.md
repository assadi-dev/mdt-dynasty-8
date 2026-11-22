# Types et catégories de biens

Tables, services, routes API, seed et page de gestion en place · 18/10/2026, `position` retirée le 05/11/2026, page de gestion le 05/11/2026 (cf. `page-types-et-categories.md`) · `features/property-types/`, `features/property-categories/`, `database/drizzle/schemas/property-types.ts`, `property-categories.ts`

## Décision

- **Deux tables de référence**, qui serviront de classement aux futurs biens (`properties/`) :
  - **`property_types`** : le type d'un bien, la liste du menu « Toutes les catégories » de la V1
    (Appartement, Garage, Prestige Sud…). Colonnes : `id` (texte, UUID), `name`, `isVisible`
    (booléen, `true` par défaut), `...timestamps` (`createdAt`, `updatedAt`, `deletedAt`). **Plus de
    `position`** depuis le 05/11/2026 (migration `0026`) : l'ordre d'affichage des types sera géré ailleurs,
    en attendant les listes se trient par nom.
  - **`property_categories`** : la catégorie d'un bien, second axe de classement indépendant du
    type. Colonnes : `id` (texte, UUID), `name`, `isVisible` (booléen, `true` par défaut, ajouté le
    05/11/2026, migration `0027`), `...timestamps`. `isVisible` est exposé par le DTO (création, modification partielle,
    réponses) et par la route d'action groupée `POST /api/v1/property-categories/visibility` ; la page de gestion en fait un
    interrupteur par ligne et une action groupée « Visible » (`page-types-et-categories.md`). Pas de filtre `?isVisible=` sur la
    liste des catégories.
- **Deux features** (`property-types/`, `property-categories/`), deux ressources RBAC
  (`property-type:*`, `property-category:*`, actions `read | create | update | delete`, ajoutées au
  catalogue). Structure de `convention-code-metier.md`, en miroir de `clients/`. Le futur
  `properties/` passera par leurs services pour valider un type ou une catégorie, jamais par leurs
  repositories.
- **Nom unique** parmi les lignes non supprimées, **casse ignorée** : index unique partiel sur
  `lower(name)` où `deletedAt` est nul. Une ligne supprimée libère son nom. Le service vérifie
  avant d'écrire et lève `Conflict` (409, « Un type de bien porte déjà ce nom. » / « Une catégorie
  de bien porte déjà ce nom. ») ; l'index reste le filet contre deux écritures simultanées.
- **Suppression douce** (`deletedAt`) : les biens qui référenceront un type ou une catégorie
  supprimés restent lisibles. Les lectures filtrent les lignes supprimées.
- **Pas de `position`** (retirée le 05/11/2026) : le DTO, le tri, la création (« dernière + 1 »), `lastPosition()` et
  le seed n'en parlent plus. Une `position` envoyée à l'API est ignorée (le schéma Zod retire les clés inconnues).
  Les lectures départagent par `id`. Là où l'ordre comptait (menu « Type de contrat » d'un client, listes de choix
  de l'éditeur de bien, groupes des biens en ligne, liste publique `visible`), les types sont **triés par nom**.
- **`isVisible`** : `false` masque le type du catalogue public sans le supprimer. Filtre de liste
  `?isVisible=`.
- **CRUD** : `getById`, `collections` (liste paginée), `create`, `update` (partielle, au moins un
  champ), `delete`, `deleteMany` (`{ success, fail }`, 1 à 100 ids). Liste : `search` (chaque mot
  dans le nom), tri `name | createdAt | updatedAt` (types) ou `name | createdAt |
  updatedAt` (catégories), contrat de pagination commun (`convention-api.md` §5).
  **Le tri par défaut reste `createdAt` décroissant, comme toutes les listes** : pour une liste de
  choix, l'appelant demande `orderBy=name&orderDirection=asc`.
- **Routes API** : `GET` / `DELETE /api/v1/property-types` et `POST /api/v1/property-type`, `GET` /
  `PATCH` / `DELETE /api/v1/property-type/[id]` ; mêmes routes avec `property-categories` /
  `property-category`.
- **Seed des types** (refait le 05/11/2026) : `PropertyTypesServicesImpl.seedDefaults(file)`, appelé par `pnpm db:seed`, crée un
  type par entrée du fichier **`features/property-types/data/property_types.json`** (`[{ "name", "is_visible" }]`, un export de la V1 dont on a
  retiré `id`, `position` et les dates : **13 noms, tous visibles**). Il remplace la liste en dur de dix types (`DEFAULT_PROPERTY_TYPES`),
  qui n'existe plus ; le fichier compte trois types de plus (Prestige, Maison, villa) et garde l'orthographe de la V1 (« Entrepot » sans
  accent, « Sous sol » sans trait d'union, « villa » en minuscules). Parmi les 13, cinq étaient **supprimés** dans l'export d'origine
  (Maisons Ouvertes Sud, Prestige Nord, Décorations Proposées, Maisons Grapeseed, Prestige Sud) : ils sont repris comme types actifs,
  sur demande. `seed.ts` lit le fichier (chemin depuis la racine du dépôt) ; le mapping `is_visible` → `isVisible`, la validation
  (`propertyTypeSeedFileSchema`) et le retrait des doublons de nom (casse ignorée, le premier gagne) sont dans la feature.
  **Le seed complète, il ne remplace pas** (changé le 05/11/2026, cf. « Pourquoi ») : il ne crée que les entrées dont le **nom n'existe
  pas encore** (casse ignorée, **types supprimés compris**) ; un type qui existe n'est jamais modifié, rendu visible ni recréé, et un type
  supprimé n'est pas ressuscité. Relancer `pnpm db:seed` ne crée rien tant que le fichier n'a pas de nom nouveau. Un fichier absent ou mal
  formé n'arrête pas le seed : un message le dit et le reste se fait.
- **Seed des catégories** (05/11/2026) : `PropertyCategoriesServicesImpl.seedDefaults(file)`, appelé par `pnpm db:seed`, crée une
  catégorie par entrée du fichier **`features/property-categories/data/property_categories.json`** (`[{ "name", "is_visible" }]`, un export de la V1 dont on a retiré
  `id`, `position` et les dates : 10 noms, tous visibles). `seed.ts` lit le fichier (chemin depuis la racine du dépôt) ; le mapping
  `is_visible` → `isVisible`, la validation (`propertyCategorySeedFileSchema`) et le retrait des doublons de nom (casse ignorée, le
  premier gagne) sont dans la feature. **Même règle que les types : il complète par nom**, catégories supprimées comprises, sans rien
  modifier de l'existant. Un fichier absent ou mal formé n'arrête pas le seed : un message le dit et le reste se fait. Le fichier vit dans
  le dossier `data/` de la feature (il était d'abord dans `maquette/property_types.json`, déplacé le 05/11/2026) ; il doit être
  **versionné** et présent là où l'on lance le seed (le chemin part de la racine du dépôt).

## Pourquoi

- Seed qui **complète par nom** (05/11/2026) plutôt que « premier remplissage seulement » (choix du 18/10/2026, abandonné) : à la mise en place
  de la page, les tables n'étaient pas vides (8 types et une catégorie créés à la main ou par l'ancien seed) et `pnpm db:seed` ne créait donc
  rien du fichier. Les noms des lignes **supprimées** comptent comme connus, pour ne pas ressusciter ce qu'un administrateur a supprimé
  exprès. Contrepartie assumée : un type ou une catégorie **renommé** laisse son ancien nom libre, et un nouveau `pnpm db:seed` le
  recrée tant que le fichier le contient.
- Index sur `lower(name)` : « garage » et « Garage » désigneraient deux filtres identiques dans le
  catalogue.
- Tri par défaut inchangé : l'écart au contrat commun aurait surpris ; la position est un réglage
  du hook de liste, comme le tri par nom des clients.
- Ressources RBAC séparées de `property` : ce sont des réglages de l'agence, qu'on peut confier à
  d'autres que ceux qui gèrent les biens.

## Où dans le code

- Schémas : `database/drizzle/schemas/property-types.ts`, `property-categories.ts` ; migration
  `0006_property_types_categories.sql`.
- Features : `features/property-types/`, `features/property-categories/` (`dto/`, `entities/`,
  `repositories/`, `services.ts`, `data/`, `tests/`). Valeurs de départ : `data/property_types.json` et
  `data/property_categories.json` (`seedDefaults`).
- Routes : `app/api/v1/(property-types)/`, `app/api/v1/(property-categories)/` (tests dans
  leurs `tests/`).
- Seed : `database/drizzle/seed.ts`. Permissions : `features/roles/entities/permissions.ts`.

## Points ouverts

- **Clés RBAC à valider** (`property-type:*`, `property-category:*`) : propositions, comme les
  autres ressources non validées de `CLAUDE.md`.
- **Lecture publique** : le catalogue sans compte devra lister les types visibles
  (`isVisible: true`, par nom) ; `collections` exige `property-type:read` et ne convient pas. La méthode
  publique `visible` existe (`GET /api/v1/property-types/visible`), de même que `PropertyCategoriesServicesImpl.visible()` pour les
  catégories (`GET /api/v1/property-categories/visible`, ajoutée le 05/11/2026 : le filtre « Catégorie » de la Galerie).
- **Ordre d'affichage des types** : plus de colonne depuis le 05/11/2026, « géré ailleurs » (où, reste à
  décider). Tant qu'il n'existe pas, le catalogue et les menus trient par nom.
- **Règle « type / catégorie utilisé par un bien »** : à poser dans `deleteMany` / `delete` quand
  `properties/` existera (`reason` dédiée dans `fail`).
- **Front** : l'éditeur de bien (`/properties/editor`) lit ces listes par `services/property-options.api.ts`,
  les hooks `useFetchPropertyTypeCollection` / `useFetchPropertyCategoryCollection` et `usePropertyOptions`
  (types et catégories de A à Z, une page de 100) : les **vraies données de la
  base**, le mock seulement pour les tests (`NODE_ENV === "test"`, 21/10/2026). La catégorie y est
  **facultative** (`decisions/biens.md`) et son champ est grisé quand la liste est vide. La page de réglages est
  `/dashboard/property-types-and-categories` (`page-types-et-categories.md`).
- **Sens du mot « catégorie »** : tranché le 05/11/2026, la Galerie (max 10 catégories × 10 biens) utilise
  `property_categories` (cf. `galerie.md`).
