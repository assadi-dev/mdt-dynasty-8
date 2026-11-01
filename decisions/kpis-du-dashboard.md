# Indicateurs du tableau de bord (service et route)

Décidé et codé le 01/11/2026 · `features/dashboard/`, `GET /api/v1/dashboard/kpis` · la page `/dashboard` (rangée du haut) lit cette route

## Décision

- **Une route, une requête** : `GET /api/v1/dashboard/kpis` rend `{ summary, revenueByTransactionType }`, ce que lisent les
  trois cartes de la rangée du haut. Les cartes partagent la même clé TanStack Query (`DASHBOARD_STATS.kpis`) et lisent
  leur part avec `select` : une seule requête part.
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

- **Revenu : calculé depuis les dates du contrat, pas depuis `accumulatedTotal`.** Une vente est payée une fois, à sa
  conclusion ; une location est payée dès sa création puis à chaque jour entier écoulé (aux instants `début + k jours`),
  jusqu'à sa fin (`endedAt`) ou jusqu'à maintenant. Le cumul stocké n'avance que par le cron, qui n'existe pas encore, et ne
  dit rien d'une période. (Ferme le point « revenu sur une période » de `statistiques-revenus.md`.)
- **Clients** : sans période et pour toute l'agence, ce sont **les clients de la table** `clients` (non supprimés), avec leur
  croissance depuis le lundi. Dans tous les autres cas (un employé, ou une période), ce sont **les clients distincts des
  contrats retenus** ; un client sans contrat n'y figure pas, et la croissance compare à ceux dont un contrat avait déjà
  commencé avant le lundi.
- **Page** : elle n'envoie **aucune période** (décidé le 01/11/2026) : tout s'affiche, depuis le début. Les libellés
  « ce mois » disparaissent (« Indicateurs », « au total »), le champ `month` de la réponse aussi. Un sélecteur de
  période (la pastille de la maquette mobile) n'aura qu'à passer `from` et `to` à `useFetchDashboardKpis`.
- **Mock** : `NEXT_PUBLIC_USE_DASHBOARD_MOCK=true` (et les tests) remplace l'appel réseau par `mocks/dashboard.mock.ts`.

## Limites connues

- **Toutes les lignes du périmètre sont lues** puis additionnées côté serveur : le calcul reste lisible et testé, mais il
  coûte de plus en plus à mesure que la table grossit. Passer l'agrégation en SQL, ou lire un total tenu à jour par le cron,
  est la suite naturelle si le volume monte.
- **Une vente supprimée compte toujours** : une vente n'a pas de fin de contrat, et `endedAt` ne dit pas si c'est une
  suppression ou un changement de statut. À trancher (exclure les ventes dont la transaction est supprimée ?).
- **Les contrats d'avant `transaction_stats` ont une fin approximative** (voir `statistiques-revenus.md`) : leur revenu l'est
  aussi. Une transaction créée après le peuplement n'est suivie qu'une fois le service `transactions` branché ou le seed
  relancé : tant que ce n'est pas fait, elle n'apparaît pas dans les indicateurs.
- Les bornes se lisent à l'heure du serveur ; pas de fuseau propre à l'utilisateur.
