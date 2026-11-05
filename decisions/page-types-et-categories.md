# Page Types et catégories

Page en place, branchée sur l'API réelle · 05/11/2026 · `app/(private)/dashboard/(entreprise)/property-types-and-categories/`, route `/dashboard/property-types-and-categories`, `APP_PAGES.propertyTypesAndCategories`

Pas de maquette dédiée : la page reprend la trame de « Marges et taxes » (`page-charges.md`) — onglets, tableau partagé, barre d'actions groupées.

## Décision

- **Une page, deux onglets** : « Types » (les `property_types`) et « Catégories » (les `property_categories`), cf. `types-et-categories-de-biens.md`.
  Dans le menu **Gestion de l'entreprise**, à côté de « Marges et taxes ». L'onglet est dans l'URL (`?view=categories`, les types par
  défaut, rien d'écrit) ; **changer d'onglet efface** page, taille, recherche, tri et filtre de l'onglet quitté. Chaque onglet a son
  nombre (requête d'une ligne, `pageSize=1`, clé `count` sous le préfixe `collection`).
- **Droits.** Consulter la page demande la ressource RBAC **`manage-property-types-and-categories:read`** (ressource ajoutée au catalogue,
  **une seule action `read`** : lien du menu et lecture de la page) **et** le droit de lire la liste de l'onglet (`property-type:read` ou
  `property-category:read`). Ajouter, modifier, supprimer et rendre visible restent gouvernés par `property-type:*` et
  `property-category:*`, que l'API vérifie vraiment (les formulaires de bien lisent ces listes sans passer par la page). Sans la ressource de
  page, ou sans aucun droit de lecture : « Accès restreint », aucune requête. Un lien `?view=` interdit retombe sur l'onglet permis.
  **À faire côté données :** `pnpm db:seed` donne `manage-property-types-and-categories:*` au Patron (`completeDefaultPermissions`) ; les
  autres rôles se règlent dans « Rôles & permissions » (section Gestion de l'entreprise, « Types et catégories de biens »).
- **Tableau partagé `DataTable`**, mode serveur, état dans l'URL, 15 par page (puis 30 et 60).
  - **Types** : TYPE (médaillon + nom) · VISIBILITÉ (interrupteur seul, centré, **sans texte** à côté) · CRÉÉ LE. Tri par défaut **par nom,
    de A à Z**. Filtre « Visibilité » (Tous / Visibles / Masqués → `?isVisible=`). Pas de colonne « Ordre » ni « Modifié le ».
  - **Catégories** : CATÉGORIE (médaillon + nom) · VISIBILITÉ (interrupteur seul, centré, comme les types) · CRÉÉE LE. Tri par défaut par nom.
    Pas de filtre « Visibilité » sur cet onglet (la recherche est le seul réglage).
  - La date est la **date de création** (`createdAt`, triable) ; « Modifié le » n'existe plus (remplacé le 05/11/2026).
  - L'état de visibilité d'un type se lit à la position du rond, à la bulle (survol et focus) et au rôle `switch` (`aria-checked`) ; le
    nom accessible de l'interrupteur porte le nom du type.
  - Sous `sm`, seuls le nom (et la visibilité des types) restent ; les dates se masquent. **Pas de vue cartes mobile** (à faire).
- **Interrupteur de visibilité** : `PATCH /property-type/[id]` avec ce seul champ ; pendant la requête il montre la valeur demandée, si l'API
  refuse il revient et le toast dit pourquoi. Grisé sans `property-type:update`.
- **Formulaires en fenêtre** (560 px, saisie protégée d'un faux clic, un seul bouton) : type = nom + « Visible dans le catalogue » (visible au
  départ) ; catégorie = nom (la visibilité se change par l'interrupteur du tableau ou l'action groupée, pas dans le formulaire, qui
  **garde** la visibilité actuelle : renommer une catégorie masquée ne la démasque pas). Nom déjà pris : 409, toast, la fenêtre reste ouverte.
- **Actions** : menu « ⋮ » de ligne (Modifier, Supprimer en dernier) ; cases à cocher et barre flottante dès que l'une des actions
  groupées est permise.
  - **Types** : **« Visible »** (permission `property-type:update`) puis **« Supprimer »** (en dernier).
  - **Catégories** : **« Visible »** (permission `property-category:update`) puis **« Supprimer »** (en dernier), comme les types (06/11/2026).
  - « Visible » ouvre une fenêtre avec la liste des types (ou catégories) cochés et un **interrupteur Oui / Non** (« Oui » au départ, le mot
    et la phrase d'aide suivent l'interrupteur) ; « Appliquer » envoie un seul `POST /api/v1/property-types/visibility` (ou
    `/property-categories/visibility`) `{ ids, isVisible }`, réponse
    `{ success, fail }` (`convention-api.md` §4.1). Tout réussi : toast de réussite (« visibles » / « masqués ») ; rien : erreur avec les
    raisons ; entre les deux : avertissement. La sélection se vide, les listes de choix des formulaires de bien se rechargent (même préfixe de
    clés de requête que la page Biens).
  - La route ne se confond pas avec `GET /property-types/visible` (la liste publique du catalogue).
- **Lecture partagée avec la page Biens** : la liste vient de `fetchPropertyTypeCollectionApi` / `fetchPropertyCategoryCollectionApi` et des
  hooks `useFetchPropertyTypeCollection` / `useFetchPropertyCategoryCollection` (`properties/`), avec les clés `PROPERTY_TYPES` /
  `PROPERTY_CATEGORIES` (clé `count` ajoutée) ; la page ne possède que les **écritures** (`services/property-types.api.ts`,
  `property-categories.api.ts`) et leurs mutations, qui invalident ce préfixe.
- **`position` retirée** du schéma des types (migration `0026_property_types_drop_position.sql`, générée par `pnpm db:generate`, **à appliquer par
  `pnpm db:migrate`**) : l'ordre d'affichage sera géré ailleurs, les listes trient par nom. Cf. `types-et-categories-de-biens.md`.

## Où dans le code

- Page : `app/(private)/dashboard/(entreprise)/property-types-and-categories/` (`components/{form,modal,selection-actions,table}/`, `hooks/`, `services/`,
  `types/`, `tests/`).
- Serveur : `features/property-types/` et `features/property-categories/` (`setVisibilityMany`, `updateManyVisibility`), routes
  `app/api/v1/(property-types)/property-types/visibility/` et `app/api/v1/(property-categories)/property-categories/visibility/`.
- Textes : `constants/property-classification.ts`, `property-type.ts`, `property-category.ts`. RBAC : `features/roles/entities/permissions.ts`,
  `constants/permissions.ts`. Menu : `components/shared/DashboardLayout/services/navigation.ts`.
- Tests : `tests/classification-page.test.tsx`, `tests/classification-api.test.ts`, et ceux de `features/property-types/` et
  `app/api/v1/(property-types)/tests/`.

## Points ouverts

- **Vue mobile en cartes** (comme « Marges et taxes ») : non faite, le tableau se réduit seulement.
- **Où se gère l'ordre d'affichage des types** : reste à décider (voir plus haut).
- **Lien du menu** : une seule permission par entrée ; un rôle qui n'aurait que `property-category:read` ne verrait la page que s'il a aussi
  `manage-property-types-and-categories:read` (la ressource de page gouverne l'accès, pas les deux).
- **Règle « type / catégorie utilisé par un bien »** à la suppression : toujours à poser (cf. `types-et-categories-de-biens.md`).
- **Nom de la ressource** : `manage-property-types-and-categories` (lu « ty » comme « types » dans la demande) — à confirmer avant le premier
  `pnpm db:seed`, car la clé est ensuite stockée en base dans `role_permissions`.
