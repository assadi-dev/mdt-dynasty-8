# Données par routes API et TanStack Query

Règles écrites et appliquées à `clients` · 17/10/2026 · `.claude/rules/convention-api.md`, `.claude/rules/convention-requetes.md`, `app/api/v1/`

## Décision

Les pages de gestion lisent et écrivent leurs données par des **routes API** (`app/api/v1/`) et
**TanStack Query** : un hook de lecture par requête, un hook de mutation par ressource, un
service `*.api.ts` qui porte les `fetch`. Les server actions de « Mon profil » restent ; on n'en
crée pas de nouvelles pour une ressource.

Ces règles viennent du projet `open-mdm-stack` (`apps/web`), adaptées à Dynasty 8. Ce qui est
repris tel quel, ce qui change :

| Sujet | Repris | Adapté ici |
|---|---|---|
| Handlers | `try/catch` + `handleApiError` | **`export async function`** (déclaration inchangée, pas de fonction fléchée imposée) ; `readJsonBody` / `readSearchParams` génériques |
| Organisation des routes | groupe `(ressource)` sous `v1/`, collection au pluriel, écritures au singulier, `DELETE` avec `{ ids }` | + `GET /client/[id]` (la fiche existe) ; **suppression unique séparée** (`DELETE /client/[id]` → `204`, lève) ; suppression multiple → `200 { success, fail }` |
| Validation | — | **dans le service** (DTO de la feature), pas dans la route : pas de `schema.ts` ni d'`endpoints.ts`, pas de proxy vers un backend |
| Dossiers d'une page | `hooks`, `services`, `types`, `components/{table,forms,modals,selection-actions}` | **sans préfixe `_`** (décision de l'utilisateur) ; `form/` et `modal/` restent au singulier (convention existante) ; pas de `dto/` ni de `mocks/` dans la page |
| Fichiers | `<page>.api.ts`, `.queries.ts`, `.utils.ts` | idem, en **kebab-case** (usage du repo) |
| Réponse API validée | DTO Zod de la page | **schéma de la feature** réutilisé (`ClientSchema`, `ClientCollectionSchema`) : une seule source |
| Pagination | page, taille, recherche, tri, filtres dans l'URL, une query par page | contrat `page` / `pageSize` / `orderBy` / `orderDirection` (pas `limit` / `sort=-champ`) ; réponse `{ items, total, page, pageSize, pageCount }` ; `query` est le **DTO** (objet), pas une chaîne |
| Clés de requête | `UPPER_SNAKE` pluriel, préfixe `collection` | idem + `forget` : une fiche supprimée est oubliée, pas rechargée |
| Toasts / textes | Sonner, textes dans `constants/<entité>.ts` | **toujours `@/lib/toaster`** (jamais Sonner ni `components/ui/toast`) ; `constants/client.ts` ; titre de page depuis `APP_PAGES` ; description d'erreur = message d'un refus 4xx, jamais d'un 5xx |

## Pourquoi

- Choix de l'utilisateur : les actions passent par des routes API et TanStack Query, avec des
  services d'appel `fetch` et des hooks de lecture / d'écriture.
- Validation dans le service : les règles métier et les permissions y sont déjà ; une seconde
  validation dans la route divergerait.
- Suppression : un élément (`Promise<void>`, lève si introuvable) et plusieurs
  (`{ success, fail }`) sont deux appels distincts (choix de l'utilisateur). L'action multiple
  rend compte élément par élément : une sélection périmée ne fait pas échouer les autres, et
  l'utilisateur sait lesquels ont échoué et pourquoi.
- Raison du choix de la structure singulier / pluriel : non consignée (reprise du projet
  d'origine).

## Règles

Le détail est dans les deux fiches de règles ; en une phrase : composant → hook → service →
route → `features/*/services.ts`, jamais de `fetch` dans un composant, jamais de validation ni de
permission dans une route.

## Où dans le code

- Règles : `.claude/rules/convention-api.md`, `convention-requetes.md`, `convention-code.md`
  (règles 6 à 8), `convention-code-metier.md` §7 (listes paginées) et §8 (actions multiples).
- Routes : `app/api/v1/(clients)/` ; helpers : `app/api/api-handlers.ts`.
- Pagination et schémas communs : `core/params.ts` ; `lib/query-string.ts`,
  `lib/http-error-message.ts`.
- Exemple complet : `app/(private)/(gestions)/(agence)/clients/` et `features/clients/`.

## Points ouverts

- **Briques de tableau partagées** (`use-data-table`, `components/shared/data-table/`, état d'URL
  nuqs) : décrites dans `convention-requetes.md` §6, à créer avec la première page à tableau.
- **Protection des routes** : `proxy.ts` ne filtre que `/dashboard/*` ; les routes `/api/v1/*`
  n'y sont pas et s'appuient sur la seule vérification de session et de permission des services
  (401 / 403). Les pages du back-office sont protégées par le layout `app/(private)/layout.tsx`
  (`redirectNoAuth()`, côté serveur), pas par le proxy. La permission de lecture d'une page n'est
  pas vérifiée à l'affichage : sans `client:read`, la liste répond 403 et la page montre l'état
  d'erreur.
- **`BACKEND_API_BASE_URL`** (`app/api/api-handlers.ts`) et `API_BASE_URL` (`core/params.ts`)
  viennent du projet d'origine et ne servent à rien ici : à retirer.
- **Textes d'erreur des 5xx** : `HTTP_ERROR.INTERNAL_ERROR.message` n'est pas traduit ; le front
  ne l'affiche pas (toast générique), mais l'API le renvoie en anglais.
