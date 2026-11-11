# Indicateurs du tableau de bord (service et route)

Décidé et codé le 01/11/2026 · `features/dashboard/`, `GET /api/v1/dashboard/kpis` · la page `/dashboard` (rangée du haut) lit cette route

## Décision

- **Une route, une requête** : `GET /api/v1/dashboard/kpis` rend `{ summary, revenueByTransactionType, activityByWeekday,
  topContributors, latestTransactions }`, ce que lisent les cartes du tableau de bord (les trois premières : rangée 1 ;
  les trois autres : rangées 2 et 3, ajoutées le 01/11/2026). Les cartes partagent la même clé TanStack Query
  (`DASHBOARD_STATS.kpis`) et lisent leur part avec `select` : une seule requête part.
- **Accès : la session seulement.** Tout compte connecté lit les indicateurs, quel que soit son rôle ; la route n'exige
  ni `dashboard:read` ni aucune autre permission (`AccountsServicesImpl.requireUser`). Sans session : 401.
- **Périmètre : le droit `dashboard:read-team-stats` décide de ce qui est compté, pas de l'accès.** Avec lui, toute
  l'agence ; sans lui, les seules transactions que l'employé a **vendues** lui-même (`sellerId` = sa fiche). Règle
  « chacun voit les siennes » du `CLAUDE.md`. Un compte sans fiche employé n'a rien vendu : tout est à 0.
- **Période facultative** : `from` et `to` (`AAAA-MM-JJ`) bornent les contrats par leur **date de début (`startedAt`)**,
  jours compris (`from=2026-11-01&to=2026-11-30` couvre tout novembre ; la base reçoit « `to` + 1 jour, exclu »). Une
  borne absente ne limite pas ; **sans aucune borne, tous les contrats comptent**. Un jour mal écrit ou inexistant
  (`2026-02-31`), une heure ou un début après la fin : 400. Les jours se lisent à l'heure du serveur. La session est
  vérifiée avant la période.
- **Tout est calculé sur les contrats retenus par la période** (jamais « le mois en cours » implicite) :

  | Indicateur | Définition |
  |---|---|
  | `revenue.total` | revenu des contrats retenus, cumulé jusqu'à maintenant |
  | `revenue.deltaAmount` / `deltaRate` / `since` | ce qui a été payé depuis le **lundi de la semaine en cours** (`since`), et sa part dans le revenu d'avant ; `deltaRate` vaut 0 quand il n'y avait rien avant |
  | `rentals` / `sales` | nombre de contrats retenus, par mode |
  | `clients.total` / `deltaRate` | voir ci-dessous |
  | `revenueByTransactionType.types` | revenu des contrats retenus, par type de transaction (tous les types, ceux à 0 compris, dans l'ordre de création puis du nom ; un type supprimé n'y figure que s'il a rapporté) |
| `activityByWeekday` | toujours **sept entrées**, du lundi (`weekday` 0) au dimanche (6) : combien de contrats retenus ont **commencé** ce jour-là (`startedAt`, heure du serveur), `rentals` et `sales` à part, et ce que ces contrats ont rapporté jusqu'à maintenant, `rentalsAmount` (loyers cumulés) et `salesAmount` (prix des ventes), au même calcul que le revenu total ; sommés sur sept jours, ils redonnent `rentals + sales` et `revenue.total` du résumé |
| `topContributors` | les vendeurs des contrats retenus classés par **revenu** (même calcul que le revenu total, par vendeur), à égalité le plus de contrats puis l'identifiant ; **10 au plus** (`TOP_CONTRIBUTORS_LIMIT`) ; chacun : fiche (prénom, nom, archivées comprises), `rentals`, `sales`, `amount`. Sans le droit « stats équipe », le périmètre est celui de l'employé : le classement n'a que lui |
| `latestTransactions` | les contrats retenus les plus récents d'abord (`startedAt`, puis l'identifiant), **10 au plus** (`LATEST_TRANSACTIONS_LIMIT`) : bien, type de bien, type de transaction (noms, supprimés compris), mode, total, début. Une transaction supprimée n'y est plus (elle n'a plus de ligne de suivi) |

- **Noms lus à part** : le service calcule tout sur les lignes de suivi, puis ne lit que les fiches des **vendeurs du classement**
  et les **biens des dernières opérations** (`findSellers`, `findProperties`, une poignée de lignes). Un vendeur ou un bien
  introuvable est écarté de sa liste plutôt que de casser la réponse.
- **Revenu : calculé depuis les dates du contrat, pas depuis `accumulatedTotal`.** Une vente est payée une fois, à sa
  conclusion ; une location est payée dès sa création puis à chaque jour entier écoulé (aux instants `début + k jours`),
  jusqu'à sa fin (`endedAt`) ou jusqu'à maintenant. Le cumul stocké n'avance que par le cron, qui n'existe pas encore, et ne
  dit rien d'une période. (Ferme le point « revenu sur une période » de `statistiques-revenus.md`.)
- **Clients** : sans période et pour toute l'agence, ce sont **les clients de la table** `clients` (non supprimés), avec leur
  croissance depuis le lundi. Dans tous les autres cas (un employé, ou une période), ce sont **les clients distincts des
  contrats retenus** ; un client sans contrat n'y figure pas, et la croissance compare à ceux dont un contrat avait déjà
  commencé avant le lundi.
- **Page** : par défaut elle envoie la **semaine en cours** (`from` = le lundi, `to` = aujourd'hui ; c'étaient les 7 derniers jours jusqu'au 11/11/2026) ; « Toute la période » (`?period=all`) n'envoie **ni
  `from` ni `to`** : tout s'affiche, depuis le début, et c'est aussi ce que fait l'API sans paramètre. Les libellés « ce mois »
  ont disparu (« Indicateurs », « au total »), le champ `month` de la réponse aussi. **Le sélecteur de période** (01/11/2026)
  écrit `from` et `to` dans l'URL de la page (rien pour la semaine en cours, `period=all` pour tout) (`/dashboard?from=2026-10-01&to=2026-10-31`) et les passe à cette route : **toutes
  les cartes lisent cette seule route** (une requête partagée, `DashboardPeriodProvider` donne la période à
  `useFetchDashboardKpis`), donc le résumé, le CA par type, l'activité par jour, le top 10 et les 10 dernières opérations suivent
  la même période ; aucune autre route n'est concernée. Avec une période, les deux compteurs de la rangée 1 disent « sur la
  période » à la place de « au total ». Vérifié sur la base de dev : une plage, une borne seule ou une plage sans contrat
  changent bien les cinq groupes d'indicateurs.
- **Mock** : `NEXT_PUBLIC_USE_DASHBOARD_MOCK=true` (et les tests) remplace l'appel réseau par `mocks/dashboard.mock.ts`.

## Chiffre d'affaires par secteur (11/11/2026)

`GET /api/v1/dashboard/revenue-by-zone?from=&to=&zoneIds=a,b` → `{ zones: [{ zoneId, name, amount }] }` ; `DashboardServicesImpl.revenueByZone`.

- **Le secteur est celui de la marge** : `transaction_types.zone_id` est le **seul** lien entre une zone et une transaction (les types de
  biens, `property_types`, n'ont pas de zone ; `types-de-transaction.md`, `zones.md`). Un contrat compte donc dans la zone de **son type de
  transaction** (« Location LS », « Ventes Blaine County »…), telle qu'elle est **aujourd'hui** : changer le secteur d'une marge déplace aussi
  ses contrats passés. Une marge supprimée garde son secteur. Les contrats dont la marge **n'a pas de secteur** ne figurent dans aucune zone
  (la somme des zones est alors inférieure au revenu total) ; décider d'une ligne « Sans secteur » reste à faire.
- **Même calcul que le revenu total** : le service réutilise `revenueBetween` (donc `chargesBetween`), sans le recopier. Une location est payée dès
  sa création puis à chaque jour entier écoulé, jusqu'à sa fin (`endedAt`, posée par tout statut autre qu'« En cours ») ou jusqu'à maintenant ; une
  vente une fois. Les contrats viennent de `transaction_stats`, dont les lignes disparaissent avec la transaction supprimée : une transaction
  supprimée n'est jamais comptée. Vérifié sur la base locale : **la somme des secteurs égale `summary.revenue.total`** quand tous les contrats ont un
  secteur (53 908 $ des deux côtés).
- **Mêmes règles que `kpis`** : session seulement (401 sans), périmètre par `dashboard:read-team-stats` (`scopeFactory`, partagée avec `kpis`), période
  `from` / `to` sur la **date de début du contrat** (même schéma de jours, mêmes 400, le même `periodFactory`).
- **`zoneIds`** : un ou plusieurs secteurs (`zoneIds=a,b`, doublons retirés, `listParam`) ; seuls ceux-là sont rendus, et la lecture des contrats est
  restreinte en SQL à leurs marges. Absent : tous. Une liste vide (`?zoneIds=`) est refusée (400, « Secteur invalide. ») ; un identifiant inconnu
  donne une liste vide, pas une erreur.
- **Réponse** : tous les secteurs demandés, **par ordre alphabétique** (puis identifiant), ceux à 0 compris ; un secteur **supprimé n'y figure que
  s'il a rapporté** (comme un type de transaction supprimé). Montants entiers en dollars, sans pourcentage : la part se calcule côté page.
- **Repository** (`findZoneContracts`, `findZones`) : mêmes colonnes et mêmes filtres de périmètre et de période que `findContracts`
  (`CONTRACT_COLUMNS`, `scopeAndPeriodFilters`), plus une jointure interne sur `transaction_types` (pas de filtre `deletedAt`) et `zone_id` non nul.
- **Page** : la carte de `/dashboard` (`revenue-by-zone-card.tsx`) appelle la route avec la période de la page, **sans `zoneIds`** : elle filtre dans
  la page, pour que son filtre liste toujours tous les secteurs et que cocher un secteur ne relance aucune requête. `NEXT_PUBLIC_USE_DASHBOARD_MOCK=true`
  (et les tests) la remplace par `DashboardMock.revenueByZone`.

## Limites connues

- **Toutes les lignes du périmètre sont lues** puis additionnées côté serveur : le calcul reste lisible et testé, mais il
  coûte de plus en plus à mesure que la table grossit. Passer l'agrégation en SQL, ou lire un total tenu à jour par le cron,
  est la suite naturelle si le volume monte.
- ~~**Une vente supprimée compte toujours**~~ : **réglé le 01/11/2026**. Une transaction supprimée perd sa ligne de suivi
  (`statistiques-revenus.md`, « Suppression ») : ni sa vente ni son loyer ne sont comptés.
- **Les contrats d'avant `transaction_stats` ont une fin approximative** (voir `statistiques-revenus.md`) : leur revenu l'est
  aussi. Une transaction créée depuis est suivie dès son enregistrement par le service `transactions`.
- Les bornes se lisent à l'heure du serveur ; pas de fuseau propre à l'utilisateur.
