# Statistiques de revenus (suivi des transactions)

Décidé le 01/11/2026 · **schéma codé** (`database/drizzle/schemas/transaction-stats.ts`, migrations `0022` et `0023`) et
**transactions existantes remplies** (`features/transaction-stats/`, lancé par `pnpm db:seed`) · **écriture par le
service `transactions` en place** (01/11/2026) ; le cron n'est pas fait · **endpoint de peuplement asynchrone en place** · le dashboard est sur données simulées
(`app/(private)/dashboard/mocks/`)

## Problème

Une location rapporte son loyer tant qu'elle court, alors que `transactions` ne garde que sa date de création :
le passage d'« En cours » à un autre statut n'est pas daté, et `updatedAt` bouge aussi pour les clés ou la facture.

## Décision

- **Une table de suivi, une ligne par transaction** (table `transaction_stats`, d'abord créée sous le nom `sale_location_stats` en `0022`, renommée en `0023` : cf. `transactions.md`), lue par le tableau de bord.
  Pas de suivi des paiements, pas de ligne par échéance.

  | Colonne | Contenu |
  |---|---|
  | `transactionId` | la transaction (clé, lien vers `transactions`) |
  | `basePrice`, `total` | copiés de la transaction (`total` : marge et taxes comprises) |
  | `commercialMode`, `transactionTypeId` | copiés : location (`rental`) ou vente (`sale`), et le type |
  | `sellerId`, `clientId`, `propertyId` | copiés |
  | `startedAt` | le `createdAt` de la transaction |
  | `endedAt` | vide tant que le contrat court ; sinon la date de fin (voir ci-dessous) |
  | `elapsedDays` | jours entiers écoulés de `startedAt` à `endedAt`, ou à maintenant s'il court |
  | `accumulatedTotal` | **location seulement** (vide pour une vente) : `total × (elapsedDays + 1)` |

  Les copies évitent une jointure aux stats. Une transaction **corrigée** (27/11/2026) réécrit sa ligne dans la même
  transaction SQL : elles ne divergent donc pas.

  Dans le schéma : `transactionId` est la clé primaire (clé étrangère `restrict`, comme les autres liens) ;
  `createdAt` / `updatedAt` seulement (`updatedAt` = dernière avancée du cron), pas de `deletedAt` : une transaction
  supprimée perd sa ligne (voir « Suppression »), la fin d'un contrat passe par `endedAt`. `accumulatedTotal` est un `integer` comme `total`. Garde-fous de la base : prix, jours ≥ 0 ; `endedAt` ≥
  `startedAt` ; `accumulatedTotal` rempli **si et seulement si** le mode est `rental`. Index : lignes en cours
  (`endedAt` vide, pour le cron), `startedAt`, type, vendeur.
- **Le premier jour est dû** : une location rapporte son `total` dès sa création, puis un `total` de plus à chaque
  jour entier écoulé (d'où le `+ 1`).
- **Fin du contrat** (`endedAt`) :
  - **tout statut autre qu'« En cours »** (Résilié, Perquisition, Disparu, Décédé) y met fin, à la date du
    changement ;
  - **un contrat déjà terminé** garde sa date de fin quand le statut change encore ;
  - **un retour à « En cours »** remet `endedAt` à vide : le contrat court de nouveau depuis `startedAt`, la période
    où il était arrêté est donc comptée.
- **Qui écrit** :
  - le **service `transactions`** crée la ligne à l'enregistrement de la transaction ; à chaque changement de statut
    ou suppression, il pose ou vide `endedAt` et recalcule `elapsedDays` et `accumulatedTotal`, dans la même
    transaction SQL (**fait**, voir « Écriture par le service `transactions` »). Lui seul connaît la date de fin : la
    transaction ne la garde pas ;
  - un **cron** fait avancer `elapsedDays` et `accumulatedTotal` des lignes dont `endedAt` est vide.
- **Le tableau de bord** additionne `accumulatedTotal` (locations) et `total` (ventes) ; les filtres par vendeur, bien
  ou type se font sur les colonnes copiées.
- **CA par type de transaction** : la carte « Taux appliqué » boucle sur les types de transaction (tous,
  ceux à 0 compris) et regroupe le CA par `transactionTypeId`, libellé par le nom du type (« Location LS », « Ventes
  Blaine County »…). Pas de notion de zone : les biens n'en ont pas, et on n'en ajoute pas.

## Peuplement à la demande (endpoint asynchrone, 01/11/2026)

- **Service** `TransactionStatsServicesImpl` : `populate(now?)` fait le travail (sans permission : seed et tâche de fond) ;
  `populateInBackground(schedule)` vérifie `transaction-stats:populate`, confie `populate` à `schedule` et rend
  `{ status: "accepted", acceptedAt }` sans l'attendre. Le service ne connaît pas Next : la route lui passe `after`.
- **Route** `POST /api/v1/transaction-stats/populate` (sans corps) → **`202 Accepted`**. Le travail tourne **après la réponse**
  (`after()` de `next/server`) ; son résultat, lignes créées ou erreur, est écrit dans les **journaux du serveur**
  (`[transaction-stats] Peuplement terminé : N ligne(s) créée(s).`). Une erreur du travail ne remonte à personne : elle
  est journalisée, et un nouveau lancement reprend (le peuplement ne crée que les lignes qui manquent).
- **Droit** : `transaction-stats:populate`, **réservé au rôle système** (Admin), non attribuable depuis l'éditeur de rôles
  (cf. `rbac.md`). Sans session : 401 ; sans le droit : 403.
- **Choix** : pas de route d'état ni de table des exécutions. Deux lancements en parallèle ne dupliquent rien (clé primaire
  + `ON CONFLICT DO NOTHING`), au prix d'un peu de travail en double. Un suivi d'exécution (état en mémoire, ou table) reste
  possible si l'on a besoin de savoir quand c'est fini.
- **Limite** : `after()` vit tant que la plateforme le permet (`maxDuration` du segment de route). Pour quelques milliers de
  transactions, c'est largement suffisant ; un volume bien plus grand demanderait un vrai travail de fond.

## Écriture par le service `transactions` (01/11/2026)

- **Règle** : `TransactionStatsServicesImpl.trackingRow(transaction, previous, now?)`, **pure** (pas de permission, pas
  de base), donne la ligne de suivi d'une transaction qui vient d'être écrite, `previous` étant sa ligne d'avant
  (`null` si elle n'en avait pas). La fin du contrat :

  | Transaction écrite | `endedAt` |
  |---|---|
  | « En cours » | vide (le contrat court ; un retour à « En cours » efface la fin) |
  | autre statut | la ligne d'avant si le contrat était déjà terminé, sinon `now` |

  Jamais avant `startedAt`. `elapsedDays` et `accumulatedTotal` suivent (`total × (jours + 1)` pour une location,
  vide pour une vente). Une transaction **sans ligne** en reçoit une au premier changement qui la concerne.
- **Application** : le service `transactions` construit un `TrackingRow` (`trackingRow` + un `now` pris une fois par
  écriture) et le passe aux repositories d'écriture, qui l'appliquent **dans la même transaction SQL** que la
  transaction : insertion de la ligne à la création, `INSERT … ON CONFLICT DO UPDATE` de `endedAt`, `elapsedDays`,
  `accumulatedTotal`, `updatedAt` et des copies que la correction d'une transaction fait bouger (`basePrice`, `total`,
  `commercialMode`, `transactionTypeId`, `clientId`, `propertyId`) sinon ; `sellerId` et `startedAt` ne changent jamais. Si le
  suivi échoue, la transaction n'est pas écrite.
- **Quand** : `create` toujours ; `update` **quand le corps change le statut ou corrige la transaction** (client, bien,
  type, prix, taxes ; les clés et la facture ne concernent pas le contrat, la ligne de suivi n'est pas touchée) ; `delete`
  et `deleteMany` retirent la ligne (voir « Suppression »).
- **Correction du prix d'une location** : le cumul est recalculé au nouveau total **pour tous les jours écoulés**
  (`total × (jours + 1)`), comme si le bon prix avait été saisi à la création. La fin d'un contrat terminé est gardée.
- **Dérogation de couche** : le repository de `transactions` écrit la table d'une autre feature, seule façon de garder
  une seule transaction SQL sans passer le client `db` entre services — 3ᵉ exception de `convention-code-metier.md` §0.
- **Les créations ne sont plus à rattraper par le seed** : seules les transactions d'avant ce changement dépendent
  de `populate`.

## Suppression (règle changée le 01/11/2026)

- **Une transaction supprimée est traitée comme si elle n'avait jamais existé** pour les statistiques : sa ligne de
  `transaction_stats` est **supprimée pour de bon**, dans la même transaction SQL que la suppression douce de la
  transaction (`delete`, `deleteMany`). Elle n'est donc plus comptée dans le tableau de bord, ni son loyer couru, ni
  sa vente. (Première version, remplacée le jour même : la suppression mettait fin au contrat, `endedAt = deletedAt`,
  et les jours écoulés restaient comptés.)
- **`populate` ne crée pas de ligne** pour une transaction supprimée : sans cela, relancer le seed la ferait renaître.
- **`purgeDeleted()`** retire les lignes des transactions supprimées **avant** cette règle (idempotente, sans
  permission : seed et travail de fond). Le seed l'appelle après `populate` ; `POST /api/v1/transaction-stats/populate`
  la lance aussi, et journalise `N ligne(s) créée(s), M retirée(s)`. Sur la base de dev : une ligne retirée.
- **Pas de restauration** d'une transaction aujourd'hui. Si elle existait, `populate` recréerait sa ligne (transaction
  non supprimée, sans ligne) avec une fin approximative.

## Points ouverts

- **Exécution du cron** : l'app n'a pas de planificateur. Route protégée par un secret appelée par un cron externe
  (hébergeur, crontab du serveur), tâche dans le processus Node, ou `pg_cron` ? Et sa fréquence (le chiffre du jour a
  au plus ce retard).
- ~~**Transactions existantes**~~ : **fait le 01/11/2026**, `TransactionStatsServicesImpl.populate` (appelée par le seed,
  idempotente : elle ne crée que les lignes qui manquent, les transactions supprimées exclues). Aucune transaction
  d'avant la table n'a de date de fin du changement de statut ; la fin prise est `updatedAt` pour un statut autre
  qu'« En cours » (jamais avant `startedAt`). **Une approximation, pour le passé
  seulement** : `updatedAt` bouge aussi pour les clés ou la facture, donc une transaction « Résilié » modifiée après coup
  a une fin trop tardive. Les jours se comptent par tranches de 24 h entières depuis `startedAt`, jusqu'à la fin ou
  jusqu'à l'exécution du seed. **Les transactions créées depuis sont suivies par le service `transactions`** (voir plus haut) ; le seed ne
  rattrape plus que celles d'avant.
- ~~**Revenu sur une période**~~ : **fait le 01/11/2026** (`kpis-du-dashboard.md`). Le revenu se calcule depuis `startedAt`,
  `endedAt` et `total` (jours du contrat compris dans la fenêtre), pas depuis `accumulatedTotal` ni en soustrayant deux
  cumuls ; le tableau de bord ne lit pas `accumulatedTotal`.
