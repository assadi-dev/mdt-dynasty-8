# Vider la base de données (24/11/2026)

Un service qui **vide la base de données, sans retour possible**, pour repartir de zéro avant une nouvelle reprise de la V1 (jusque-là, on
lançait à la main un `TRUNCATE` sur une liste de tables, cf. `reprise-des-biens-v1.md`). Feature `features/database/`, route
`POST /api/v1/database/truncate` ; le service s'appelle `clear` (le `truncate` de la convention est celui du repository).

## Deux méthodes (24/11/2026)

| Méthode | Route | Ce qu'elle garde en plus des comptes système et des réglages |
|---|---|---|
| `clear` | `POST /api/v1/database/truncate` | rien : **les biens partent aussi** |
| `clearKeepingCatalog` | `POST /api/v1/database/truncate-keeping-catalog` | **le catalogue** : les biens, leurs photos (et leurs médias), la galerie de l'accueil et les biens d'exception |

Même droit (`database:truncate`), même confirmation (le nom de la base), même journal (`database.truncated`, `context.scope` = `all` ou `catalog`, `keptProperties`), même
transaction SQL, mêmes erreurs. **Le journal d'audit est vidé dans les deux** (choisi le 24/11/2026 : le garder aurait obligé à garder ou à effacer les auteurs des lignes, la clé
`audit_logs.author_id` est en restriction). Le résultat dit le mode (`scope`) et le nombre de biens conservés (`kept.properties`).

`clearKeepingCatalog` sert à **reprendre les clients, les employés, les décorateurs et les locations et ventes sans refaire les biens** (111 biens, 401 photos, ~90 Mo à renvoyer).
Demandé : garder les catégories, les biens, les marges et les taxes ; **les secteurs (zones)** aussi (les marges les référencent : la base refuserait de les vider) ; les types de biens
(les biens les référencent) et les rôles restent comme dans l'autre méthode. **Choisi : la galerie et les biens d'exception sont gardés** avec les biens (ce sont des sélections faites à la main
parmi eux ; vidées, l'accueil du catalogue serait à refaire). Les médias des photos des biens restent : sans photo, un bien n'existe pas.

Le plan est un `TRUNCATE_PLANS` par mode (`repositories/truncate-plan.ts`) : les deux ne diffèrent que par cinq tables (`properties`, `property_photos`, `property_galleries`,
`gallery_categories`, `featured_properties`), que `all` vide et que `catalog` range avec les conservées. Le garde-fou lit le schéma pour **chaque** mode.

## Ce qui est vidé, ce qui reste

Demandé : tout vider **sauf les comptes des employés système**. Choisi le 24/11/2026 : **garder aussi les réglages** (rôles et permissions, marges, taxes,
secteurs, types et catégories de biens) : on peut reprendre la V1 tout de suite, et les taxes, qui n'ont pas de seed, ne sont pas perdues.

| Famille | Tables | Comment |
|---|---|---|
| **Vidées** | `audit_logs`, `bookmarks`, `client_documents`, `clients`, `decorators`, `rate_limit`, `transaction_stats`, `transactions`, `verification` — et, avec `clear` seulement, `featured_properties`, `gallery_categories`, `properties`, `property_galleries`, `property_photos` | un seul `TRUNCATE`, **sans `CASCADE`** |
| **Filtrées** | `user`, `employees`, `medias` | seuls restent le compte du **rôle système**, la fiche d'employé qui s'y rattache et le média de sa photo (avec `clearKeepingCatalog`, les médias des photos des biens aussi) |
| **En cascade** | `account`, `session`, `employee_sectors`, `employee_zones`, `employee_suspensions` | suivent leur compte ou leur fiche (`on delete cascade`) ; ceux des comptes système restent |
| **Conservées** | `roles`, `role_permissions`, `transaction_types` (marges), `taxes`, `zones` (secteurs), `property_types`, `property_categories` — et, avec `clearKeepingCatalog`, les cinq tables du catalogue | les réglages |

Pourquoi **sans `CASCADE`** : `TRUNCATE medias CASCADE` irait vider `employees` (la photo) et `user`, donc les comptes qu'on veut garder. PostgreSQL refuse de vider
une table que référence une table non vidée : le plan est donc écrit pour que toutes les tables qui se référencent soient dans la même liste.
**Tout dans une transaction SQL** : tout part ou rien. Aucun compte système → on ne vide pas (Conflict, `null` du repository) : plus personne ne pourrait se connecter.

**Garde-fou** (`tests/truncate-plan.test.ts`) : lit le schéma Drizzle et échoue si une table n'est dans aucune famille (une table ajoutée plus tard doit être classée :
jamais vidée ou oubliée par hasard), si une table gardée référence une table vidée (le TRUNCATE partirait en erreur) ou si une table en cascade ne suit plus son compte.
Vérifié par mutation (une table sortie du plan, une table oubliée : le test échoue).

## Droit : sur option

- `database:read` (le nom de la base connectée, les comptes conservés et supprimés : `GET /api/v1/database`) et `database:truncate`.
- **Disponibles au rôle système par défaut** (il a tout le catalogue, sans ligne en base) **et à tout rôle à qui un administrateur les accorde** depuis la page Rôles
  (« Base de données » : « Voir », « Vider la base »). Ce ne sont **pas** des actions réservées au système (`SYSTEM_ONLY_PERMISSIONS`, jamais accordables) : une troisième famille,
  `OPT_IN_PERMISSIONS` (`features/roles/entities/permissions.ts`) : accordables, **mais qu'aucun rôle ne reçoit de lui-même**.
- **Le Patron ne les a pas** : son contrôle total de chaque ressource (`resource:*`, seed et `completeDefaultPermissions`) les aurait emportées. `patronPermissionsFactory`
  exclut ce que le système se réserve **et** ce qui est sur option. **La copie de l'Admin ne les reprend pas** non plus. Qui les possède peut les accorder à un rang inférieur
  (« on ne donne que les droits qu'on possède »).
- `read` existe parce que la convention veut `read` en tête de chaque page de la matrice des droits (test de `constants/tests/permissions.test.ts`) et que vider se décide en voyant
  sur quelle base on est.

## Confirmation

`confirm` = le **nom de la base connectée** (`select current_database()`), retapé par l'appelant. Un autre nom est refusé (400) et **la réponse dit sur quelle base on est** : un outil
branché sur le mauvais serveur (la base de production, une autre base) ne vide rien par erreur, et la personne décide en connaissance de cause. Comparaison exacte (casse comprise).

## Journal d'audit

Le vidage efface le journal d'avant ; sa **première ligne** dit le vidage : `database.truncated` (ressource `database`, catégorie « sécurité », événement), cible = le nom de la base, contexte =
la base, l'acteur (son nom), les comptes, fiches et médias supprimés, les comptes conservés. L'**auteur** est la fiche de la session **si elle a survécu** (rôle système) ; un autre rôle
qui a la permission **perd son propre compte avec les autres** (« sauf les comptes système ») : la ligne n'a alors pas d'auteur et son nom reste dans le contexte.

## Limites

- **Le stockage S3 n'est pas touché** : les médias supprimés de la base y restent orphelins (`StorageServicesImpl.clear` vide le bucket, photos conservées comprises : à ne pas enchaîner aveuglément).
- Les **favoris** des comptes système (`bookmarks`) sont vidés comme le reste : ce sont des données, pas des réglages.
- Une table que le TRUNCATE verrouille (`ACCESS EXCLUSIVE`) bloque les requêtes concurrentes le temps du vidage.
- Les sessions des comptes système survivent : l'administrateur qui vide reste connecté.

## Vérification

**Deuxième méthode (24/11/2026)** : sur une copie de la base locale **chargée d'un jeu de test** (2 biens, 3 photos, une galerie, un bien d'exception, des clients, un document, une transaction et son suivi, un
décorateur, un employé non système avec compte, session, photo et secteur, un favori, du journal) : `catalog` garde les 2 biens, les 3 photos, la galerie et le bien d'exception, les médias passent de 7 à 4
(les 3 photos de biens et celle du compte système), et vide tout le reste ; `all` rend 0 bien et ne garde que le média du compte système ; les deux sont idempotents. (Un premier essai sur une copie
déjà vide ne prouvait rien : la base locale avait été vidée entre-temps en mode `all`, par l'outil d'import.) La première vérification, ci-dessous :

Tests unitaires (service : droit avant toute lecture, confirmation, auteur du journal selon le rôle, aucun compte système, panne ; validateur ; routes ; garde-fou du plan ; droits : le Patron, la copie de l'Admin,
l'attribution). **Sur PostgreSQL, sur une copie de la base locale** (`pg_dump` vers une base jetable, supprimée ensuite ; le script refuse de tourner sur une autre base) : 2 205 transactions, 17 comptes
dont 4 système, 49 fiches, 474 médias → 0 donnée, 4 comptes et 4 fiches conservés, 1 média (la photo d'un compte système), les 7 tables de réglages intactes, aucune session ni photo orpheline, une seule
ligne de journal (le vidage), et un second vidage qui ne supprime plus rien. La base locale n'a pas été vidée.
