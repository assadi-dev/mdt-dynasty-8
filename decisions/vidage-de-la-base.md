# Vider la base de données (24/11/2026)

Un service qui **vide la base de données, sans retour possible**, pour repartir de zéro avant une nouvelle reprise de la V1 (jusque-là, on
lançait à la main un `TRUNCATE` sur une liste de tables, cf. `reprise-des-biens-v1.md`). Feature `features/database/`, route
`POST /api/v1/database/truncate` ; le service s'appelle `clear` (le `truncate` de la convention est celui du repository).

## Ce qui est vidé, ce qui reste

Demandé : tout vider **sauf les comptes des employés système**. Choisi le 24/11/2026 : **garder aussi les réglages** (rôles et permissions, marges, taxes,
secteurs, types et catégories de biens) : on peut reprendre la V1 tout de suite, et les taxes, qui n'ont pas de seed, ne sont pas perdues.

| Famille | Tables | Comment |
|---|---|---|
| **Vidées** | `audit_logs`, `bookmarks`, `client_documents`, `clients`, `decorators`, `featured_properties`, `gallery_categories`, `properties`, `property_galleries`, `property_photos`, `rate_limit`, `transaction_stats`, `transactions`, `verification` | un seul `TRUNCATE`, **sans `CASCADE`** |
| **Filtrées** | `user`, `employees`, `medias` | seuls restent le compte du **rôle système**, la fiche d'employé qui s'y rattache et le média de sa photo |
| **En cascade** | `account`, `session`, `employee_sectors`, `employee_zones`, `employee_suspensions` | suivent leur compte ou leur fiche (`on delete cascade`) ; ceux des comptes système restent |
| **Conservées** | `roles`, `role_permissions`, `transaction_types` (marges), `taxes`, `zones`, `property_types`, `property_categories` | les réglages |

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

Tests unitaires (service : droit avant toute lecture, confirmation, auteur du journal selon le rôle, aucun compte système, panne ; validateur ; routes ; garde-fou du plan ; droits : le Patron, la copie de l'Admin,
l'attribution). **Sur PostgreSQL, sur une copie de la base locale** (`pg_dump` vers une base jetable, supprimée ensuite ; le script refuse de tourner sur une autre base) : 2 205 transactions, 17 comptes
dont 4 système, 49 fiches, 474 médias → 0 donnée, 4 comptes et 4 fiches conservés, 1 média (la photo d'un compte système), les 7 tables de réglages intactes, aucune session ni photo orpheline, une seule
ligne de journal (le vidage), et un second vidage qui ne supprime plus rien. La base locale n'a pas été vidée.
