# Statistiques de revenus (suivi des transactions)

Décidé le 01/11/2026, pas encore codé · le dashboard est sur données simulées (`app/(private)/dashboard/mocks/`)

## Problème

Une location rapporte son loyer tant qu'elle court, alors que `sale_locations` ne garde que sa date de création :
le passage d'« En cours » à un autre statut n'est pas daté, et `updatedAt` bouge aussi pour les clés ou la facture.
Seule la suppression est datée (`deletedAt`).

## Décision

- **Une table de suivi, une ligne par transaction** (nom proposé : `sale_location_stats`), lue par le tableau de bord.
  Pas de suivi des paiements, pas de ligne par échéance.

  | Colonne | Contenu |
  |---|---|
  | `saleLocationId` | la transaction (clé, lien vers `sale_locations`) |
  | `basePrice`, `total` | copiés de la transaction (`total` : marge et taxes comprises) |
  | `commercialMode`, `transactionTypeId` | copiés : location (`rental`) ou vente (`sale`), et le type |
  | `sellerId`, `clientId`, `propertyId` | copiés |
  | `startedAt` | le `createdAt` de la transaction |
  | `endedAt` | vide tant que le contrat court ; sinon la date de fin (voir ci-dessous) |
  | `elapsedDays` | jours entiers écoulés de `startedAt` à `endedAt`, ou à maintenant s'il court |
  | `accumulatedTotal` | **location seulement** (vide pour une vente) : `total × (elapsedDays + 1)` |

  Les copies figent la ligne pour les stats (pas de jointure) ; le total d'une transaction est déjà figé, elles ne
  divergent donc pas.
- **Le premier jour est dû** : une location rapporte son `total` dès sa création, puis un `total` de plus à chaque
  jour entier écoulé (d'où le `+ 1`).
- **Fin du contrat** (`endedAt`) :
  - **tout statut autre qu'« En cours »** (Résilié, Perquisition, Disparu, Décédé) y met fin, à la date du
    changement ;
  - **la suppression** (`deletedAt`) y met fin aussi ; les jours écoulés avant restent comptés. Un contrat déjà
    terminé garde sa date de fin ;
  - **un retour à « En cours »** remet `endedAt` à vide : le contrat court de nouveau depuis `startedAt`, la période
    où il était arrêté est donc comptée.
- **Qui écrit** :
  - le **service `sale-locations`** crée la ligne à l'enregistrement de la transaction ; à chaque changement de statut
    ou suppression, il pose ou vide `endedAt` et recalcule `elapsedDays` et `accumulatedTotal`, dans la même
    transaction SQL. Lui seul connaît la date de fin : la transaction ne la garde pas ;
  - un **cron** fait avancer `elapsedDays` et `accumulatedTotal` des lignes dont `endedAt` est vide.
- **Le tableau de bord** additionne `accumulatedTotal` (locations) et `total` (ventes) ; les filtres par vendeur, bien
  ou type se font sur les colonnes copiées.
- **CA par type de transaction** : la carte « Chiffre d'affaires en $ » boucle sur les types de transaction (tous,
  ceux à 0 compris) et regroupe le CA par `transactionTypeId`, libellé par le nom du type (« Location LS », « Ventes
  Blaine County »…). Pas de notion de zone : les biens n'en ont pas, et on n'en ajoute pas.

## Points ouverts

- **Exécution du cron** : l'app n'a pas de planificateur. Route protégée par un secret appelée par un cron externe
  (hébergeur, crontab du serveur), tâche dans le processus Node, ou `pg_cron` ? Et sa fréquence (le chiffre du jour a
  au plus ce retard).
- **Transactions existantes** : remplir la table pour celles déjà en base. Leur date de fin est inconnue (aucune n'est
  datée) : on prend `deletedAt` si elle est supprimée, sinon `updatedAt` pour un statut autre qu'« En cours » ?
- **Revenu sur une période** (« ce mois », évolution depuis une date) : `accumulatedTotal` est un cumul depuis le
  début. Le revenu d'une période se calcule depuis `startedAt`, `endedAt` et `total` (jours du contrat compris dans
  la période), pas en soustrayant deux cumuls.
