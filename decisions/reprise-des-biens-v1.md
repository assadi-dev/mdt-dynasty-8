# Reprise des biens de la V1

Les biens de l'ancienne version (`dorset-dream-agency`, MySQL) sont repris dans la V2 en deux temps : un **export**
vers des fichiers (fait, 18/11/2026), puis un **import** de ces fichiers en base (à faire). Le dossier d'export n'est pas
versionné (`import-v2`, dans `.gitignore`) : il pèse ~100 Mo et se régénère à la demande.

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
type) ; `mapView` est `null`. `isOnline` est `false` par défaut (`--online` pour l'inverse). `createdAt` / `updatedAt` sont
ceux de la variante, lus comme de l'UTC. Pure et testée (`database/import-v1/tests/`) ; aucune écriture en base.

Résultat du 18/11/2026 : 111 biens, 401 photos (89 Mo), 1 écarté, 30 avertissements.

## Points ouverts

- **Colonne `properties.description`** : passée en `jsonb` non nul (document TipTap vide par défaut) le 18/11/2026, par deux
  migrations générées (`0033` retire la colonne, `0034` la recrée) : `pnpm db:generate` seul produit un
  `ALTER COLUMN … SET DATA TYPE jsonb` que PostgreSQL refuse (« cannot be cast automatically », il manque un `USING`), et
  la règle « pas de SQL de migration écrit à la main » interdit de le corriger. Le prix : les descriptions déjà en base
  sont perdues par la migration ; sur la base locale, la seule qui existait a été reconvertie à la main. Le DTO, le
  formulaire et la fiche publique échangent du **Markdown** depuis l'éditeur de texte riche (18/11/2026) : `services.ts`
  convertit aux deux bouts (`docToMarkdown`, `markdownToDoc`), et une modification qui ne touche pas à la description ne
  la réécrit pas. La limite de 2 000 caractères est **supprimée** (« Garage Enorme » : 2 171 caractères de texte brut) :
  cf. `texte-riche.md`. L'import des fiches V1 en texte brut garde `textToDoc` (pas de lecture en Markdown).
- **Traçabilité** : pas de colonne `legacyId` dans `properties` (cf. `table-properties.md`). Sans elle, rejouer l'import
  crée des doublons et les locations / ventes de la V1 ne peuvent pas être rattachées. Colonne ou table de correspondance :
  à trancher.
- **Chemin d'import sans permission** : `ServicesImpl.create` exige `property:create` et une session. L'import est une
  nouvelle exception à documenter dans `convention-code-metier.md` (comme celles du §0).
- **Mise en ligne** : les biens sont exportés hors ligne, pour relire les accroches et les descriptions avant publication.
- Les accroches et noms composés sont à relire dans `rapport.md` ; ils se corrigent à la main dans `property.json`.
