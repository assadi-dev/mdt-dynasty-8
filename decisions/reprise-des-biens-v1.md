# Reprise des biens de la V1

Les biens de l'ancienne version (`dorset-dream-agency`, MySQL) sont repris dans la V2 en deux temps : un **export**
vers des fichiers (fait, 18/11/2026), puis un **import** de ces fichiers en base (fait sur la base locale, 19/11/2026).
Le dossier d'export n'est pas versionné (`import-v2`, dans `.gitignore`) : il pèse ~100 Mo et se régénère à la demande.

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

**Date de création de la V1** (demandé le 19/11/2026, pour toutes les sections) : les API de création des clients et des
employés acceptent un `createdAt` facultatif (texte ISO 8601, jamais dans le futur ni avant 2000 ; `core/dates.ts`), qui
date la ligne et sa dernière modification. L'outil y met le `created_at` de la V1 (lu comme de l'UTC) quand il existe ; sinon,
ou si le serveur le refuserait, la ligne est datée de l'import et le signale. **Le droit n'est pas durci** : quiconque peut créer un
client ou un employé peut en antidater la création. À restreindre au rôle système si cela gêne.

Les autres sections (biens, locations et ventes, décorateurs) sont annoncées « Bientôt ». Un historique des passages est
écrit dans `import-history.json`, dans le dossier de données de l'application ; la carte « Dossier storage » parcourt les
médias de la V1 (seules les photos des employés en sont envoyées pour l'instant).

Le dossier `dynasty-backup/` est ignoré par git ; `tsconfig.json`, `eslint.config.mjs` et `vitest.config.mts` l'excluent
pour que `pnpm typecheck`, `pnpm lint` et `pnpm test` de l'app ne le voient pas. Détails : `dynasty-backup/tools/README.md`.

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
- **Clients, locations et ventes de la V1** : non repris pour l'instant (leurs tables ont été vidées, pas réimportées).
