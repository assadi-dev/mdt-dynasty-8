# Table `properties` (modèle de données)

Table, migrations, features et routes API en place ; le formulaire reste sur le mock par défaut ; la voie réseau envoie les photos puis crée le bien · 18/10/2026, mis à jour le 20/10/2026 · `database/drizzle/schemas/properties.ts` et `property-photos.ts`, migrations `0008_properties_photos.sql` et `0009_drop_property_cover.sql`, `features/properties/`, `features/property-photos/`

## Décision

**`properties`**

| Colonne | Type | Remarque |
|---|---|---|
| `id` | `text` (UUID), clé primaire | |
| `name` | `text` non nul | **pas unique**, doublons acceptés |
| `typeId`, `categoryId` | `typeId` `text` non nul ; `categoryId` `text` **nullable** (un bien peut n'avoir aucune catégorie, migration `0010`). Clés étrangères vers `property_types` / `property_categories` (`restrict`) | index sur chacun (règle « type utilisé par un bien ») |
| `tagline` | `varchar(50)` non nul | l'accroche (50 caractères au plus) |
| `description` | `jsonb` non nul, document TipTap vide par défaut (`EMPTY_TIPTAP_DOC`) | migrations `0033` et `0034` (18/11/2026) : la colonne était `text`. L'app lit et écrit du **Markdown** (`docToMarkdown` / `markdownToDoc`, `lib/tiptap.ts`, dans `services.ts` ; l'éditeur de la modal : cf. [texte-riche.md](texte-riche.md)), **sans limite de longueur** ; une modification qui ne touche pas à la description ne la réécrit pas, pour ne pas perdre la mise en forme d'un bien repris de la V1. Cf. [reprise-des-biens-v1.md](reprise-des-biens-v1.md) |
| `isFurnished` | `boolean`, `false` par défaut | |
| `chestType` | enum `none \| onRequest \| chest`, `none` par défaut | « Pas de coffre », « Sur demande », « Avec coffre » |
| `chestCapacity` | `integer`, `0` par défaut | en kg ; 0 sans coffre ou « sur demande » |
| `address` | `text` non nul | |
| `mapView` | `jsonb` nullable | **tout ce que dit la carte, sans arrondi** : `{ "x": -1265.42, "y": -812.77, "center": [-1266.28861003861, -811.585365853658], "zoom": 5 }`. `x`, `y` = le **repère** du bien ; `center` = le **centre de la vue** que le catalogue réaffiche ; `zoom` = entier de 1 à 6. `null` = bien sans repère. Pas de colonnes `x` / `y` à part |
| `commercialMode` | enum `rental \| sale \| both`, `both` par défaut | |
| `rentalPrice`, `salePrice` | `integer`, `0` par défaut | 0 = « non concerné » (le mode ne comprend pas ce prix). Pas de `factoryPrice` |
| `isOnline` | `boolean`, `true` par défaut | visible dans le catalogue |
| `isAvailable` | `boolean`, `true` par défaut | achetable ou louable |
| `createdAt`, `updatedAt`, `deletedAt` | helper `timestamps` | suppression douce |

**`property_photos`** (liaison ordonnée, plusieurs photos par bien) : `id` (UUID), `propertyId` (clé étrangère `cascade`), `mediaId` (clé étrangère vers `medias`, `cascade`), `position` (entier, 1 = en premier : **la photo en position 1 est la couverture du bien**), `...timestamps` (donc **suppression douce**). Index unique partiel sur `(propertyId, mediaId)` là où `deletedAt` est nul (un média ne figure qu'une fois parmi les photos actives ; une photo retirée libère sa place) ; index sur `(propertyId, position)` ; **pas d'unicité sur `position`** (réordonner crée des doublons transitoires).

**Contraintes `check`** (la base reste cohérente même sans passer par le service) :

- coffre : `chestCapacity > 0` si et seulement si `chestType = 'chest'`, et `0` sinon ;
- commercialisation : `rental` impose `salePrice = 0` et `rentalPrice > 0`, `sale` impose l'inverse, `both` impose les deux prix `> 0` ;

Aucun `check` pour le repère : `mapView` est complet ou nul.

**Décidé le 18 et le 19/10/2026, à la demande :**

- **Coffre à trois états** (enum + capacité, pas un booléen : il n'en porte que deux).
- **La couverture est la photo en position 1**, sans colonne à part (décidé le 19/10/2026, « pour moins de complexité »). Les essais précédents sont abandonnés : `properties.coverMediaId` (cohérence entre deux tables à tenir à la main), puis `property_photos.isCover` (index unique, `check`, relais au retrait et à la restauration). Choisir une autre couverture revient à **mettre la photo en première position** ; contrepartie : la couverture ne peut plus différer de la première photo de la galerie.
- **Photos en suppression douce, restaurables 30 jours.** La suppression définitive au bout de 30 jours (purge) est **reportée à la feature `storage`** (retirée le 19/10/2026).
- **Nom de bien non unique** : des doublons sont acceptés.
- **Caractéristiques : plus tard** (voir « Prochaines features »).
- **Repère et vue de la carte : une seule colonne `jsonb` `mapView`**, sans arrondi (« exactement ce que renvoie la carte »).
- **Mode de commercialisation : `rental | sale | both`** (et non `rent`).
- `tagline` pour l'accroche, `chestType` / `chestCapacity` pour le coffre, `salePrice` pour le prix de vente ; pas de `createdBy`, pas de `factoryPrice` ; `isPrestige` est une **catégorie** (« Prestige »), pas une colonne ; les « biens d'exception » auront leur table de liaison.

## Pourquoi

- **Enum + capacité** : trois états explicites et lisibles dans la base, un `check` qui interdit « sur demande, 500 kg » ou « avec coffre, 0 kg ». Un booléen nullable ferait porter un sens métier au `NULL`.
- **Mode stocké en plus des zéros** : le 0 dit « non concerné », le mode dit pourquoi. Le `check` les tient d'accord.
- **`mapView` en `jsonb`, repère compris** : tout ce que dit la carte (où est le bien, comment elle est cadrée) s'écrit et se lit d'un bloc ; objet complet ou colonne nulle, donc plus de règle à contrôler. Contrepartie : pas de colonnes typées ni de `check` sur les coordonnées (la validation reste celle de Zod). **Une recherche « biens proches de… » reste possible** : distance euclidienne sur `(map_view->>'x')::float8` et `(map_view->>'y')::float8` (la carte est plane, en coordonnées du jeu) ; vérifié sur une base de test. À cette échelle un parcours complet suffit. Si la table grossit : un index d'expression `gist` sur `point(x, y)` (opérateur `<->` pour les plus proches, sans PostGIS), ou deux colonnes générées (`generatedAlwaysAs`) lues dans le `jsonb`, ajoutées plus tard par une migration sans toucher au code de l'app. Il faut viser `x` et `y` (le repère), pas `center`.
- **`restrict` sur le type et la catégorie** : ils ne se suppriment qu'en douce. Le type est non nul (un `set null` y est impossible) ; la catégorie accepte `NULL` depuis le 20/10/2026, mais garde `restrict` : une suppression réelle resterait refusée plutôt que de retirer en silence la catégorie des biens.
- **Suppression douce des photos sur 30 jours, nom non unique** : raisons non consignées.

## Règles

- **Les photos sont une feature à part** (`property-photos`, voir [photos-des-biens.md](photos-des-biens.md)) : la couverture, l'ordre, le retrait et la restauration y sont tenus. `properties` l'appelle (création avec ses photos, lecture du bien avec les siennes) ; elle n'appelle jamais `properties` (elle lit la ligne du bien, rien de plus).
- **Un bien en ligne a toujours une photo** : on ne retire pas la dernière photo d'un bien en ligne (409), et on ne met pas en ligne un bien sans photo (409).
- **Prix** : 0 = non concerné ; `rental` met `salePrice` à 0, `sale` met `rentalPrice` à 0, `both` exige les deux, et un prix demandé est supérieur à 0. Le service normalise (le prix hors mode part à 0), comme le `check`.
- **Coffre** : une capacité sans « avec coffre » part à 0 ; « avec coffre » exige une capacité supérieure à 0.
- **Modification partielle** : le service reconstitue le bien entier, applique les champs envoyés, et **revalide l'ensemble** (changer de mode remet l'autre prix à 0, repasser en « location et vente » exige le prix qui était à 0). Les photos (donc la couverture) ne passent pas par là.
- **Création avec photos** : le bien est écrit, puis ses photos attachées par la feature `property-photos` ; si cet ajout échoue, **le bien créé est supprimé en douce** (pas de bien sans ses photos). Créer avec des photos demande donc `property:create` **et** `property:update` (les photos se gèrent avec les droits du bien).
- **Type et catégorie** : un id inconnu dans le corps est une erreur de saisie (400), pas un 404. **Depuis le 05/11/2026, le type est facultatif et la catégorie obligatoire** : sans type (`null`, `""` ou absent), rien n'est vérifié et le bien s'écrit avec `type_id` nul ; la catégorie est toujours exigée (création et modification : `null` ou `""` → 400, on ne la retire pas) ; en modification, un champ absent ne change pas (cf. `decisions/biens.md`). La vérification passe par les services de ces features (donc `property-type:read` et `property-category:read`).
- **Pas de `Conflict` sur le nom** : un double envoi accidentel du formulaire créerait deux biens identiques ; le bouton est verrouillé pendant l'envoi.
- **Mise en ligne et disponibilité** sont indépendantes (aucune ne force l'autre).

## Prochaines features

- **Caractéristiques d'un bien** (liste de paires nom / valeur, table enfant liée à `properties`) : reportée à la demande, aucun écran ne la porte pour l'instant. À trancher avec sa maquette : table enfant libre ou catalogue partagé plus table de liaison ; une valeur ou plusieurs (`value` plutôt que `values`, mot-clé SQL) ; une colonne `position` pour l'ordre. `isFurnished` reste une colonne (c'est une pastille de l'aperçu).
- **Biens proches d'une position** : possible sur `mapView` (voir plus haut), pas demandé encore.
- **Purge à 30 jours** : retirée pour l'instant, à reprendre avec `storage` et S3 (voir [photos-des-biens.md](photos-des-biens.md)).

## Où dans le code

- Schémas : `database/drizzle/schemas/properties.ts`, `property-photos.ts` (types `PropertiesSqlInfer` / `PropertiesSqlInsert`, `PropertyPhotosSqlInfer` / `PropertyPhotosSqlInsert`) ; migrations générées `0008_properties_photos.sql` (crée les deux tables) puis `0009_drop_property_cover.sql` (retire `cover_media_id` de `properties`) ; **pas appliquées à la base de dev** : `pnpm db:migrate`.
- Features : `features/properties/` (`dto/`, `entities/`, `repositories/`, `services.ts`, `tests/`) et `features/property-photos/` (idem).
- Routes : `app/api/v1/(properties)/` (`properties`, `properties/available`, `properties/online`, `property`, `property/[id]`) et `app/api/v1/(property-photos)/` (voir [photos-des-biens.md](photos-des-biens.md)), tests dans leurs `tests/`.
- Le schéma Zod `features/properties/dto/schema.ts` est partagé avec le formulaire (une seule source de vérité). **Renommages faits le 19/10/2026** dans le DTO, le formulaire, le mock et les tests : `summary` en `tagline`, `storageType` / `storageCapacity` en `chestType` / `chestCapacity` (0 au lieu de `null`), `sellingPrice` en `salePrice`. Le mode reste `rental`.
- Le DTO de création reçoit `photos: [{ id: <id du média> }, …]` dans l'ordre voulu (la première est la couverture) ; le bien rendu porte `photos` (feature `property-photos`, triées par `position`) : sa couverture est `photos[0]`. La modification ne porte pas sur les photos.

## Points ouverts

- **Brancher le formulaire sur l'API** : fait. Le formulaire appelle les routes (les mocks ne servent plus qu'aux tests) ; un bien demande au moins une photo pour être mis en ligne, et l'envoi des fichiers (route `POST /api/v1/upload/pictures`, feature `storage`, lignes `medias`) existe.
- **Choisir la couverture** dans le formulaire : fait à l'étape 4, on promène une photo sur la première (échange de places) ; voir [photos-formulaire.md](photos-formulaire.md). Un bouton « Définir comme couverture » (`POST …/photo/[mediaId]/cover`) n'est pas dessiné dans la maquette.
- **Purge à 30 jours** : à écrire avec `storage` (mécanisme, portée, usage, et ne supprimer que les médias plus référencés) : détail dans [photos-des-biens.md](photos-des-biens.md).
- **Plafond de photos par bien** (30) : plafond technique, pas une règle de la maquette ; à confirmer.
- **Cadre du catalogue** : à centre et zoom égaux, une carte plus petite montre moins de terrain. Si l'agent a déplacé la vue loin du repère, le repère peut sortir du cadre du catalogue ; le front pourrait retomber sur la vue centrée sur le repère quand il n'est pas visible (côté front).
- **Un bien dont le type est masqué** (`isVisible = false`) apparaît-il au catalogue ? Règle de lecture publique, à écrire avec la page du catalogue.
- **Reprise des biens de la V1** : sans traçabilité (pas de colonne `legacyId`, décidé le 19/11/2026) : un import unique depuis les fichiers de l'export (`pnpm db:import-v1`), voir [reprise-des-biens-v1.md](reprise-des-biens-v1.md).
- **Lecture publique** : le catalogue sans compte devra lister les biens en ligne ; `collections` exige `property:read` et ne convient pas. Une méthode de lecture publique est à ajouter avec la page du catalogue.
