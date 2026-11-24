# Reprise des biens de la V1

Les biens de l'ancienne version (`dorset-dream-agency`, MySQL) sont repris dans la V2 en deux temps : un **export**
vers des fichiers (fait, 18/11/2026), puis un **import** de ces fichiers en base (fait sur la base locale, 19/11/2026).
Le dossier d'export n'est pas versionné : il pèse ~100 Mo et se régénère à la demande. Il s'appelait `import-v2/` à la racine ; **depuis le
19/11/2026 il est rangé dans l'outil d'import, `dynasty-backup/tools/biens/`** (dossier ignoré par git avec le reste de `dynasty-backup/`) : les
deux scripts `pnpm db:export-v1` et `pnpm db:import-v1` y pointent par défaut.

## Ce qui est décidé (18/11/2026)

- **Une variante active d'un bien actif = un bien V2.** L'unité du catalogue de la V1 est la variante
  (`properties → variants → gallery_variants → photos`). Le nom devient « Bien - Variante », sans répéter ce qui est déjà
  dit (`composeName`).
- **Les biens et variantes supprimés ne sont pas repris** (266 biens, 391 variantes).
- **La description reste au format TipTap.** Le JSON de la V1 est repris tel quel ; le texte brut des premières fiches est
  converti en document (un paragraphe par bloc, un saut de ligne par ligne) ; une description vide devient le document
  d'un éditeur vide (`{"type":"doc","content":[{"type":"paragraph"}]}`). Un résumé trop long pour l'accroche devient la
  description quand le bien n'en a pas.
- **L'accroche** (50 caractères au plus, obligatoire en V2 ; `resume` est vide pour 101 biens sur 103 en V1) : le résumé de
  la V1 s'il tient ; sinon la première phrase de la description si elle fait une accroche complète (12 à 50 caractères,
  majuscule, pas de « : » final) ; sinon générée depuis le titre et la catégorie (« Appartement · Appart Franklin Vide »,
  ou « Garage 10 voitures · Location et vente » quand le titre dit déjà la catégorie ; le titre seul s'il faut tronquer).
  Déterministe, relisible dans `rapport.md`.
- **Photos** : dédoublonnées par contenu à l'intérieur d'un bien (la V1 a parfois enregistré deux fois le même fichier),
  ordre de la V1 (la première photo marquée « couverture », sinon la première par rang puis nom d'origine) ; le format est
  lu dans le **contenu** du fichier (quelques `.jpg` sont des WebP ou des PNG) et l'extension corrigée.
- Le bien V1 « Appart Aqua » n'a aucune variante active, donc aucune photo : **écarté** (la V2 exige une photo).

## L'export : `pnpm db:export-v1`

`database/import-v1/` (lit le `*.sql.gz` de `dynasty-backup/backup-dynasty-8/` sans base MySQL, puis le dossier
`storage/images/properties/`) écrit `import-v2/` :

```
import-v2/
├── manifest.json            # tout à plat : source, nombre, et les enregistrements ci-dessous
├── rapport.md               # écartés, accroches à relire, noms composés, avertissements
└── 0001-appart-franklin-vide/   # <id de la variante>-<nom>
    ├── property.json            # legacy (ids V1), review, property (valeurs à insérer), photos (ordre, sha256…)
    └── photos/01.jpg, 02.png…   # 1 = la couverture
```

`property` porte les valeurs de `properties` aux noms des colonnes Drizzle ; `categoryName` et `typeName` remplacent
`categoryId` / `typeId` (les identifiants de la V2 se résolvent à l'import ; `typeName` est `null`, la V1 n'a pas de
type) ; `mapView` est `null`. `isOnline` est `false` par défaut (`--online` pour l'inverse), mais l'import ne le lit pas (il met les biens en ligne : voir plus bas). `createdAt` / `updatedAt` sont
ceux de la variante, lus comme de l'UTC. Pure et testée (`database/import-v1/tests/`) ; aucune écriture en base.

Résultat du 18/11/2026 : 111 biens, 401 photos (89 Mo), 1 écarté, 30 avertissements.

## L'import : `pnpm db:import-v1`

Décidé le 19/11/2026 : **un seul passage, sans traçabilité des identifiants de la V1** (ni colonne `legacyId`, ni table de
correspondance). Relancé, l'import crée les biens une seconde fois ; les locations et ventes de la V1 ne seront pas
rattachées aux biens par un identifiant. Avant l'import, les tables `properties`, `clients`, `transactions` et leurs
liaisons (`property_photos`, `featured_properties`, `property_galleries`, `transaction_stats`, `client_documents`) ont été
vidées à la main (un `TRUNCATE` sur la liste des huit tables, sans `CASCADE` ; la table `medias`, partagée, n'est pas vidée).

`database/import-v1/import.ts` lit `import-v2/manifest.json`, puis pour chaque bien, dans l'ordre : ses photos sur S3
(`photos/properties/{timestamp}.{ext}`, un timestamp par photo) et leur ligne `medias`, puis la ligne `properties`
(`toPropertyInsert` : `categoryName` devient `categoryId`, `typeId` reste `null`, dates de la V1) et ses `property_photos`
(rang 1 = la couverture). Avant la première écriture, il vérifie que chaque catégorie existe (`pnpm db:seed`) et que chaque
fichier est là ; `--dry-run` s'arrête à ces vérifications. Les biens sont importés **en ligne** (demandé le 19/11/2026 : le
`isOnline` du manifeste n'est jamais lu) ; `--offline` les importe hors ligne. La première erreur arrête tout : le bien en cours peut être à
moitié écrit, on vide les tables et on recommence.

Le script vit hors de `features/` (comme `seed.ts`) : sans session, il appelle les repositories (`medias`, `properties`,
`property-categories`, `property-photos`) et `StorageServicesImpl.put` sans passer par les services qui exigent une
permission (`ServicesImpl.create` : `property:create`). Aucune exception n'est ajoutée à `convention-code-metier.md` : ce
n'est pas une feature.

Résultat du 19/11/2026 (base locale) : 111 biens, 401 photos (les 401 objets présents sur S3), tous **en ligne**, tous avec
une couverture. 74 descriptions vides, 37 reprises (la V1 n'a que des titres, paragraphes, listes à puces, sauts de ligne,
règles horizontales, gras, italique et souligné ; le Markdown de l'éditeur ne garde pas le souligné, mais le document en
base ne change que si l'on modifie la description).

## L'outil d'import (Tauri) : `dynasty-backup/tools/`

Demandé le 19/11/2026 : une application de bureau (Tauri 2, React, TypeScript, shadcn base-nova, thème lux de l'app) qui
se connecte au serveur de la V2 (Better Auth, session gardée côté Rust) et envoie les données de la V1 **par l'API**, un
bouton et une barre de progression par donnée. Deux sections sont faites :

- **Clients** (`POST /api/v1/client`) : 838 sur 858 ; les 20 sans prénom ou sans nom (des entreprises saisies dans un seul
  champ) sont écartés et listés.
- **Employés et comptes** (`POST /api/v1/employee`, qui crée la fiche et le compte) : 17 sur 17 (38 supprimés non repris).
  Grade de la V2 = poste de la V1 (3 Patron, 1 Manageur, 13 Employé), identifiant = partie locale de l'adresse de la V1,
  téléphone de remplacement `555-0100` quand il est illisible. Les mots de passe de la V1 (bcrypt) ne se reprennent pas : la
  V2 en génère un temporaire par compte, que l'outil affiche une seule fois (copier, exporter en CSV) et n'écrit nulle part
  d'autre. **Photos** : 8 employés sur 17 en ont une ; après la création, l'outil envoie le fichier du dossier `storage`
  (`images/employees/`, lu par Rust, `POST /api/v1/upload/pictures?prefix=photos/employees`) puis le pose
  (`PATCH /api/v1/employee/[id]/photo`) ; un échec de photo n'annule pas l'employé, il est signalé. À relire : « Admin Admin », « Admin Celia » et « Melou Admin » ressemblent à des comptes
  techniques de la V1 (Patron, Patron, Employé).

**Date de création de la V1** (demandé le 19/11/2026, pour toutes les sections) : les API de création des clients, des
employés et des décorateurs acceptent un `createdAt` facultatif (texte ISO 8601, jamais dans le futur ni avant 2000 ; `core/dates.ts`), qui
date la ligne et sa dernière modification. L'outil y met le `created_at` de la V1 (lu comme de l'UTC) quand il existe ; sinon,
ou si le serveur le refuserait, la ligne est datée de l'import et le signale. **Le droit n'est pas durci** : quiconque peut créer un
client, un employé ou un décorateur peut en antidater la création. À restreindre au rôle système si cela gêne.

**Locations et ventes** et **Décorateurs** : troisième et quatrième sections de l'outil, voir plus bas. Les biens sont annoncés
« Bientôt » (ils se reprennent par `pnpm db:import-v1`). Un historique des passages est
écrit dans un fichier JSON par serveur, dans le dossier de données de l'application (voir plus bas) ; la carte « Dossier storage » parcourt les
médias de la V1 (les photos des employés et des décorateurs en sont envoyées ; celles des biens viennent du dossier de l'export).

Le dossier `dynasty-backup/` est ignoré par git ; `tsconfig.json`, `eslint.config.mjs` et `vitest.config.mts` l'excluent
pour que `pnpm typecheck`, `pnpm lint` et `pnpm test` de l'app ne le voient pas. Détails : `dynasty-backup/tools/README.md`.

## Locations et ventes : le service `features/imports/` (19/11/2026)

Décidé le 19/11/2026 après l'introspection des deux bases (2 261 transactions dans la V1, 15 supprimées non reprises) : un
**service dédié à la reprise**, `features/imports/`, appelé par l'outil Tauri par `POST /api/v1/import/transaction` (une requête par
transaction : la barre de progression, les refus et les avertissements de l'outil suivent chaque ligne). Réservée au rôle système
(`import:run`, dans `SYSTEM_ONLY_PERMISSIONS` : l'Admin l'a sans ligne en base, le Patron ne l'a pas). L'outil lit le dump et
envoie, rien de plus ; **toutes** les règles V1 → V2 sont dans `features/imports/services.ts`. Le corps garde le vocabulaire de la
V1 (`importTransactionSchema`) : statut `cancelled`, service « Location LS », `selling_price`, `unit_price`, taxe `rate`.

### Ce qui est repris, et ce qui ne l'est pas

2 246 transactions vivantes → **2 200 reprises** :

|                                                                   | Transactions | Décision                                                     |
| ----------------------------------------------------------------- | ------------ | ------------------------------------------------------------ |
| Vendeur supprimé de la V1 (31 personnes, 1 221 transactions)      | reprises     | fiche **archivée** créée, sans compte                        |
| Client saisi dans un seul champ (20 entreprises, 48 transactions) | reprises     | client « Entreprise … » créé                                 |
| Client supprimé de la V1 (2 clients)                              | 4 écartées   | non repris                                                   |
| Variante ou bien supprimé de la V1                                | 42 écartées  | non repris (la V2 exige une photo, ces biens n'existent pas) |

Sans les deux premières décisions, seules 970 transactions auraient eu leur vendeur, leur client et leur bien dans la V2.

### Les conflits, et comment ils sont réglés

| Conflit                                                                                                                                                        | Règle retenue                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Convention** : une feature ne touche pas aux repositories d'une autre ; la reprise écrit des clients, des employés, des transactions et leur suivi           | 5ᵉ exception de `convention-code-metier.md` : les repositories de `imports/` lisent et écrivent ces tables, **dans une seule transaction SQL** (fiche créée + transaction + suivi : tout ou rien). La règle reste dans `services.ts` (même schéma que les exceptions 3 et 4)                                                                                                                                                                 |
| **Droits** : les écritures de l'historique (vendeur, dates, prix et marge figés, bien indisponible) n'existent dans aucune route ordinaire                     | Une route et une permission dédiées, réservées au système. **Aucun champ privilégié n'est ajouté à `POST /api/v1/transaction`** (vendeur = employé connecté, total recalculé, `createdAt` absent)                                                                                                                                                                                                                                            |
| **Pas de traçabilité des identifiants de la V1** (décision du 19/11) mais il faut relier chaque transaction à son client, son bien et son vendeur              | Chaque fiche se retrouve par son **identité** : client = prénom, nom, date de création ; bien = nom composé (bien et variante, règle de l'export des biens) et date de création de la variante ; vendeur = prénom, nom, date de création, archivées comprises. Unicité vérifiée sur les données : clients 838/838, biens 111/111, employés 17/17. Deux fiches pour une identité : **refus** (« reprise ambiguë »), jamais un choix au hasard |
| **Relancer doublerait** les transactions                                                                                                                       | La reprise est **idempotente** : une transaction du même client, bien, type et instant de création est reconnue (`status: "existing"`, HTTP 200) et pas réécrite. La V1 n'a aucun doublon exact sur cette clé. Les fiches créées (entreprises, vendeurs archivés) sont retrouvées par la même règle                                                                                                                                          |
| **Prix** : la V1 n'a pas de marge, ses taxes sont des **montants en dollars** (`rate`), `selling_price` est le total final et `unit_price` le prix avant taxes | Base = `unit_price` avec taxes, sinon `selling_price` ; taxes figées en `fixed` ; **marge figée à 0 %** (celle du type fausserait les totaux : Blaine County a −20 % en V2, pas en V1) ; total = `selling_price` de la V1. Un total qui ne tombe pas juste est gardé et signalé (aucun cas dans les données)                                                                                                                                 |
| **Règles de l'API ordinaire** (prix ≥ 1 $, bien disponible, mode du bien, 1 à 99 clés, taxes de la table)                                                      | Non appliquées à l'historique : seules les contraintes de la base valent. Le mode est celui du type de transaction ; les taxes (Prestige, Garage Résidence, Piscine à 25 $) n'ont pas besoin de ligne dans `taxes` : la transaction en garde la copie                                                                                                                                                                                        |
| **Clés** : 0 clé (contrainte `key_count >= 1`) ou quantité aberrante (1 246, 3 602 et 5 175 : un numéro de clé saisi dans la quantité)                         | 1 clé, **signalée** (11 avertissements). Le numéro de clé (« ? », « X ») et la facture (« + P ») sont gardés tels quels, nettoyés des espaces                                                                                                                                                                                                                                                                                                |
| **Statuts**                                                                                                                                                    | `ongoing`, `cancelled` → `terminated`, `investigation` reste `investigation` (la V2 l'appelait `search`, renommé le 19/11/2026), `disappearance` → `missing`, `death` → `deceased`                                                                                                                                                                                                                                                           |
| **Suivi des revenus** (`transaction_stats`)                                                                                                                    | Écrit avec la transaction, par `TransactionStatsServicesImpl.trackingRow` : un contrat en cours court jusqu'à maintenant, un contrat terminé a pris fin à la dernière modification de la V1 (`updated_at`) — le même résultat que `populate` pour les transactions déjà écrites                                                                                                                                                              |
| **Types de transaction** (le service de la V1)                                                                                                                 | Retrouvé par son nom parmi les marges de la V2 : les cinq services utilisés existent (Location LS, Location Blaine County, Location Las Venturas, Ventes LS, Ventes Blaine County) ; « Favelas » n'est pas en V2 et la V1 ne s'en sert pas. Un service absent est un refus de la ligne                                                                                                                                                       |
| **Vendeur supprimé**                                                                                                                                           | Fiche archivée avec son nom et son genre seulement (ni téléphone, ni IBAN, ni compte), `deletedAt` de la V1. Deux « Romy Lyons » (rôles différents) restent deux fiches : leur date de création les distingue                                                                                                                                                                                                                                |
| **Entreprise**                                                                                                                                                 | « Entreprise » en prénom, le nom saisi en nom (« Pawnshop » → « Entreprise Pawnshop » ; « Entreprise Aéroport » ne répète pas le mot). Le genre est celui de la V1. À renommer depuis la fiche client si besoin                                                                                                                                                                                                                              |
| **Concurrence**                                                                                                                                                | Aucune contrainte d'unicité sur les clients : deux appels simultanés pourraient créer deux fois la même entreprise. L'outil envoie **un par un**, dans l'ordre de la V1 ; ne pas lancer deux passages à la fois                                                                                                                                                                                                                              |

`dryRun: true` résout et vérifie sans rien écrire (`status: "ready"`).

### Vérification (19/11/2026)

Sur une **copie** de la base locale (supprimée ensuite ; la base locale n'a reçu aucune transaction) : essai à blanc 2 200 prêtes et
aucun refus ; reprise réelle 2 200 créées (20 entreprises, 31 vendeurs archivés, 2 200 lignes de suivi) ; relance 2 200 déjà
reprises, rien de réécrit. La somme des prix de la V1 (1 187 386 $) est celle des totaux de la V2. La liste des locations et ventes
lit les vendeurs archivés et les entreprises. À faire depuis l'outil : **Locations et ventes** après Clients, Employés et Biens
(le dossier `storage` n'est pas nécessaire).

## Décorateurs (19/11/2026)

Quatrième section de l'outil, par **l'API existante** (pas de service dédié : rien à relier, un décorateur n'a ni client, ni bien, ni
vendeur) : `POST /api/v1/decorator`, puis la photo (`POST /api/v1/upload/pictures?prefix=photos/decorators`, `PATCH
/api/v1/decorator/[id]/photo`), comme les employés. Il faut le droit `decorator:create` et `decorator:update-photo`.

**Introspection** : 13 décorateurs dans la V1 (`decorator_profiles`), aucun supprimé ; la table `decorators` de la V2 est vide. Les 11
photos sont dans `storage/images/decorators/` (JPEG et PNG, 488 Ko au plus, sous la limite de 5 Mo ; 2 fichiers du dossier ne sont
référencés par personne et ne sont pas repris). Les 13 sont repris, sans écart.

| V1 | V2 |
|---|---|
| `first_name`, `last_name` | `firstName`, `lastName` (espaces autour retirés : « Khaliya  » → « Khaliya ») |
| `email` | `email`, en minuscules ; **« x » (la V1 obligeait à saisir une adresse) devient vide**, sans avertissement ; une autre valeur illisible est retirée et signalée |
| `phone` | `phone` (vide si seulement des espaces ; illisible : retiré et signalé) |
| `experience` | `experience` |
| `speciality` | `decorationType` |
| `average_time` | `averageCreationTime` (« / » de la V1 gardé tel quel) |
| `created_at` | `createdAt`, nouveau champ **facultatif** de `POST /api/v1/decorator` (même règle que les clients et employés : `core/dates.ts`, date aussi la dernière modification). Il fixe l'ordre de « Les signatures » de l'accueil (les 8 derniers inscrits) |
| `photo_id` | la photo, envoyée **sans recadrage** (carrés ou paysages, la V2 en attend en 3:4 : à voir sur la page `/decorators`) |

Un texte libre plus long que la limite du serveur est coupé et signalé plutôt que refusé (aucun cas dans les données). **Non
idempotent**, comme les clients : relancer crée les décorateurs une seconde fois (l'outil prévient quand le serveur en contient déjà).

**Vérification** : le dump réel, préparé par l'outil et créé par le service sur une copie de la base (supprimée ensuite) : 13 créés,
dates de la V1 reprises (`updated_at` = `created_at`), « Les signatures » dans l'ordre. La photo suit le même chemin que celle des
employés (éprouvé sur la base locale) ; non rejouée ici (S3).

## Les biens dans l'outil (19/11/2026)

Cinquième section de l'outil : la reprise des biens, jusque-là faite par le script `pnpm db:import-v1`, se fait maintenant **depuis l'outil**.

**Source** : le dossier de l'export, rangé dans l'outil (`dynasty-backup/tools/biens/`, 111 dossiers, 401 photos, 87 Mo). L'outil le lit par
Rust (un `property.json` par bien, les photos seulement comptées) et le montre dans « Sources de la V1 » (« Dossier des biens (export) »,
modifiable). Ce n'est pas le dump : l'export (nom composé, accroche, description TipTap, photos dédoublonnées et ordonnées) est un travail déjà
fait et relisible dans `rapport.md`.

**Règle demandée** : chaque dossier est parcouru ; le bien est retrouvé par son **nom** (`property.name`) ; **s'il existe, il est mis à jour,
sinon il est créé** (en ligne).

**Un service dédié, comme pour les transactions** : `POST /api/v1/import/property` (`features/imports/`, `import:run`, rôle système). L'API
ordinaire des biens ne convient pas : elle n'échange que du **Markdown** pour la description (la conversion perdrait la mise en forme TipTap de la
V1, le souligné par exemple), ne prend ni `createdAt` ni catégorie par nom, et ne dit pas ce qui diffère. La route reçoit les valeurs de
`property.json` telles quelles (description en document TipTap, catégorie par son nom, dates de la V1).

| Conflit | Règle retenue |
|---|---|
| **Existence par le nom** : deux biens de la V1 portent le même nom (« 505 ROCKFORD DRIVE NORTH », créés à deux minutes d'écart) | Le nom désigne le bien ; si le serveur en a **plusieurs** de ce nom, la date de création de la V1 désigne le bon, sinon refus (« mise à jour ambiguë »). L'outil signale les deux dossiers. Si un seul des deux existe encore sur le serveur, le second le met à jour : à éviter en gardant les deux |
| **Qu'est-ce qu'on met à jour ?** | Les champs de **contenu** seulement, **et seulement ceux qui diffèrent** : accroche, description (comparée en JSON, l'ordre des clés ne compte pas), catégorie, meublé, coffre, mode et prix. **Jamais `isOnline` ni `isAvailable`** (états de gestion que le back-office change après l'import : une location réelle ne doit pas être remise « disponible »), ni les dates de création. Le type et l'adresse ne sont mis à jour que si l'export en donne un (la V1 n'a pas de type, et beaucoup de biens n'ont pas d'adresse : un « vide » n'efface rien) |
| **Photos d'un bien existant** : ne pas les renvoyer à chaque passage (400 fichiers = autant de médias et d'objets S3 orphelins) | Les photos se **reconnaissent** par nom d'origine, taille et ordre (la première est la couverture) : l'export en envoie les descripteurs, le serveur les compare à celles du bien. Identiques : rien ne part. Différentes : le serveur répond `photos-required`, l'outil envoie les fichiers (`POST /api/v1/upload/pictures?prefix=photos/properties`) puis renvoie la demande avec les ids ; les anciennes photos sont retirées (suppression douce, restaurable 30 jours, comme dans l'éditeur) |
| **Bien sans photo** (la V2 exige une photo) | Un bien nouveau n'est écrit qu'avec ses photos ; si elles ne se posent pas, la ligne écrite est retirée. Une photo qui ne part pas refuse ce bien, l'import continue |
| **Relance** | Idempotente : un bien identique à l'export est « déjà repris » et rien n'est écrit. Premier essai sur les 111 biens déjà en base (faits par le script) : 111 identiques |
| **Catégorie** | Retrouvée par son nom parmi celles de la V2 (`pnpm db:seed`) ; inconnue : refus de ce bien |
| **Repères sur la carte** | La V1 n'en a pas ; un export qui en porterait un est refusé plutôt que perdu en silence |

Extension de la 5ᵉ exception de convention (`convention-code-metier.md`) : les repositories de `imports/` lisent aussi `property_categories`,
`property_types`, `property_photos` et `medias`, et écrivent `properties` ; les photos se posent par `PropertyPhotosServicesImpl` (`attach`, `replace`).

`dryRun: true` compare sans rien écrire. Le script `pnpm db:import-v1` existe toujours (pointé sur le nouveau dossier) mais ne sert plus : il n'a ni mise
à jour ni reconnaissance des photos, et relancé il double les biens.

**Vérification** : les 111 dossiers comparés à la base locale (lecture seule) : 111 « identique ». Sur une copie de la base (supprimée ensuite) :
bien nouveau (photos demandées puis posées, description et dates de la V1 intactes), relance (identique), accroche et prix modifiés (seuls ces
champs changent), photos remplacées (les anciennes retirées), relance (identique).

## Journal d'audit des reprises (24/11/2026)

Demandé le 24/11/2026 : **chaque fiche reprise s'inscrit dans `audit_logs`**, comme si elle avait été ajoutée ce jour-là, **à sa date de création de la V1**.
Avant, la reprise des transactions et des biens n'écrivait aucune ligne, et celle des clients, employés et décorateurs (par l'API ordinaire) les
écrivait **à l'instant de l'import**. L'**auteur** dépend de la fiche : le vendeur pour une transaction, **la session connectée** pour le reste.

| Fiche reprise | Par | Ligne | Auteur | Date |
|---|---|---|---|---|
| **Transaction** | `POST /api/v1/import/transaction` (service dédié) | `transaction.created` | le **vendeur** de la transaction (`sellerId` : fiche reprise, ou fiche archivée créée pour un vendeur supprimé de la V1) | `createdAt` de la transaction |
| **Bien** | `POST /api/v1/import/property` (service dédié) | `property.created` | la **session** (`currentUser.employeeId`, `null` pour un compte sans fiche) | `createdAt` du bien |
| **Décorateur** | `POST /api/v1/decorator` (API ordinaire) | `decorator.created` | la **session** | `createdAt` imposé, **rôle système seulement** |
| **Employé** | `POST /api/v1/employee` (API ordinaire) | `employee.created` | la **session** | `createdAt` imposé, **rôle système seulement** |

**Transactions et biens** (services de reprise, idempotents) :

| Question | Règle retenue |
|---|---|
| **Quelle ligne** | la **même forme que l'ajout dans l'application** : transaction → cible figée = le bien, client « Prénom Nom », bien, type, statut, clés, facture, prix de base, taxes et total dans la saisie, mode dans le contexte ; bien → cible figée = son nom, adresse cherchable, catégorie et type figés `{ id, label }`, description en Markdown, prix du seul mode offert, photos `{ id, name }`. Faite par `AuditServicesImpl.row` (pure, datée par `event.createdAt`) ; la forme est recopiée de `TransactionsServicesImpl.create` et `PropertiesServicesImpl.create` (qui n'exposent pas la leur) : si l'une change, l'autre suit |
| **Atomicité** | transaction : écrite dans la **même transaction SQL** que la transaction et son suivi (extension de la 5ᵉ exception de `convention-code-metier.md`), la ligne du journal échoue → rien n'est écrit. Bien : le bien et ses photos s'écrivent par des services distincts (pas de transaction SQL commune) ; le journal vient **après**, et s'il échoue la reprise lève, **le bien reste** : la relance le retrouve par son nom et pose sa ligne. C'est l'inverse du journal des actions ordinaires (best-effort : il ne fait jamais échouer l'action), mais une reprise est un acte de l'outil, relançable, dont on veut un résultat complet |
| **Existence** | une seule ligne `*.created` par fiche (même ressource, même action, même cible) ; **si elle existe, elle est réécrite** (auteur, date, libellés, saisie), sinon créée. Le seul endroit où le journal se modifie (`ImportsWriteRepositoriesImpl.upsertJournal`) |
| **Fiche déjà reprise** | transaction `existing` / bien `unchanged` : la fiche n'est **pas** réécrite, mais sa ligne du journal est posée ou remise à jour, d'après ce qui est **en base** (son vendeur, ses prix ; le bien et ses photos). **Relancer la reprise remplit donc le journal des fiches déjà reprises**. Un bien `updated` rafraîchit aussi la saisie de sa ligne |
| **Un bien du même nom créé dans l'application** | le bien est retrouvé **par son nom** : un bien de même nom créé à la main (date de création ≠ celle de la V1) n'est pas un bien repris ; **sa ligne « Bien ajouté » et son vrai auteur ne sont pas touchés** (`audit: null`) |
| **Essai à blanc** (`dryRun`), photos à envoyer | n'écrivent rien, journal compris (`audit: null`) |

Le résultat de la reprise d'une transaction **et d'un bien** porte un champ de plus, `audit` (`"created"` | `"updated"` | `null`) : l'outil Tauri ne lit que
`status`, il continue de marcher sans changement (il pourrait afficher ce champ plus tard).

**Décorateurs et employés** : l'outil passe par l'API ordinaire (rien à relier, pas de service de reprise) ; leur création écrit déjà la ligne, avec la session
pour auteur. Seule la **date** change : quand `createdAt` est imposé, la ligne prend la même date (`auditCreatedAt`, `lib/audit-created-at.ts`,
transmise par `event.createdAt` à `AuditServicesImpl.record`). **Réservée au rôle système**, comme `import:run` : le droit de créer une fiche permet
de l'antidater (`createdAt` est ouvert à qui peut créer), pas d'antidater le journal, sinon tout compte qui crée choisirait la date de sa propre ligne d'audit.
Un autre rôle garde une ligne datée à l'écriture. **Limite : pas d'existence ni de mise à jour** — ces créations ne sont pas idempotentes (relancer crée de
nouvelles fiches, donc de nouvelles lignes) et les fiches déjà reprises gardent leur ligne datée de l'import (celle des décorateurs n'existe même pas : elle date
du 22/11/2026). Un service de reprise dédié (retrouver par l'identité, mettre à jour, `upsertJournal`) réglerait les deux ; il n'est pas fait.
**Les clients** (même API ordinaire, 839 lignes `client.created` datées des 20–23/11/2026) ont le même écart ; ils n'ont pas été demandés.

**Concurrence** : aucune contrainte d'unicité sur `audit_logs` ; comme pour les clients, ne pas lancer deux passages de la reprise à la fois.

**Effet à connaître** : « Mes activités » compte les `transaction.created` et `property.created` d'un employé **sur la période choisie** : une location de la V1
compte pour son vendeur, un bien repris pour la session qui l'a importé (l'administrateur), dans la plage qui contient leur date de création. Rien n'est
compté en dehors de ces dates.

**Vérification (24/11/2026)** : tests unitaires des services (journal, auteur, date, catégorie, déjà repris, essai à blanc, bien créé dans l'application, journal qui
échoue), de `AuditServicesImpl.row` / `record` datés, de `auditCreatedAt` et de la création des décorateurs et des employés (rôle système, autre rôle, sans date).
Sur la base locale, avec des lignes de test supprimées ensuite : l'upsert crée puis met à jour **la même** ligne (auteur, date et libellé changent, une seule ligne) ; sans
cible il n'écrase rien ; `record` écrit à la date donnée ; `createTransaction` écrit la transaction, son suivi et sa ligne de journal (auteur = vendeur, même date que la
transaction), et une ligne de journal qui échoue annule toute l'écriture. Après une relance de l'import par l'utilisateur sur la base locale : 2 202 lignes
`transaction.created` datées de la V1, aucune en double.

## L'historique de l'outil : une sauvegarde par serveur (19/11/2026)

L'historique des passages (`import-history.json`, un seul fichier jusque-là) est maintenant **un fichier par serveur**
(`import-history/<serveur>.json`, par exemple `http-localhost-3000.json`) : **une nouvelle adresse de serveur ouvre une autre sauvegarde**,
une adresse déjà vue retrouve son fichier. Le pied de l'écran dit quel serveur et quel fichier, et « Réinitialiser la sauvegarde » (avec
confirmation, refusé pendant un import) supprime le fichier du serveur connecté seulement ; les données déjà envoyées au serveur ne bougent
pas. L'ancien fichier unique est réparti par serveur à la première lecture puis renommé `import-history.legacy.json` (jamais supprimé).

## Points ouverts

- **Colonne `properties.description`** : passée en `jsonb` non nul (document TipTap vide par défaut) le 18/11/2026, par deux
  migrations générées (`0033` retire la colonne, `0034` la recrée) : `pnpm db:generate` seul produit un
  `ALTER COLUMN … SET DATA TYPE jsonb` que PostgreSQL refuse (« cannot be cast automatically », il manque un `USING`), et
  la règle « pas de SQL de migration écrit à la main » interdit de le corriger. Le prix : les descriptions déjà en base
  sont perdues par la migration ; sur la base locale, la seule qui existait a été reconvertie à la main. L'app échange du
  Markdown avec l'éditeur de la modal (cf. [texte-riche.md](texte-riche.md)) et `services.ts` convertit aux deux bouts ;
  une modification qui ne touche pas à la description ne la réécrit pas.
- **Mise en ligne** : les biens sont importés en ligne (visibles dans le catalogue public dès l'import). Les accroches
  générées (97 sur 111) et les noms composés se relisent dans `rapport.md` et se corrigent dans `property.json` **avant**
  l'import, ou ensuite depuis `/properties` ; `--offline` pour relire avant de publier.
- **Médias orphelins** : vider `property_photos` et `client_documents` laisse leurs lignes `medias` et leurs fichiers S3 (13
  photos de biens et 2 documents de clients sur la base locale) : aucun bien ne les
  référence plus, rien ne les retire.
- **Autres bases** : appliquer `0033` ailleurs efface les descriptions des biens existants. L'import en production reste à
  décider (base à vider, MinIO / S3 de production, biens publiés ou non).
- **Clients et locations et ventes de la V1** : les clients et les employés se reprennent par l'outil ; les locations et ventes ont
  leur service (ci-dessus), à lancer depuis l'outil sur chaque base. Les 20 entreprises et les 31 vendeurs archivés ne se créent
  qu'à ce moment-là.
- **Antidater** : `import:run` est réservée au système, mais `createdAt` des clients, des employés et des décorateurs reste ouvert à tout
  compte qui peut les créer (cf. plus haut).
