# Table `properties` (modèle de données)

Table, migrations, features et routes API en place ; le formulaire reste sur le mock · 18/10/2026, mis à jour le 19/10/2026 · `database/drizzle/schemas/properties.ts` et `property-photos.ts`, migrations `0008_properties_photos.sql` et `0009_photo_cover.sql`, `features/properties/`, `features/property-photos/`

## Décision

**`properties`**

| Colonne | Type | Remarque |
|---|---|---|
| `id` | `text` (UUID), clé primaire | |
| `name` | `text` non nul | **pas unique**, doublons acceptés |
| `typeId`, `categoryId` | `text` non nuls, clés étrangères vers `property_types` / `property_categories` (`restrict`) | index sur chacun (règle « type utilisé par un bien ») |
| `tagline` | `varchar(50)` non nul | l'accroche (50 caractères au plus) |
| `description` | `text` non nul, `''` par défaut | |
| `isFurnished` | `boolean`, `false` par défaut | |
| `chestType` | enum `none \| onRequest \| chest`, `none` par défaut | « Pas de coffre », « Sur demande », « Avec coffre » |
| `chestCapacity` | `integer`, `0` par défaut | en kg ; 0 sans coffre ou « sur demande » |
| `address` | `text` non nul | |
| `mapView` | `jsonb` nullable | **tout ce que dit la carte, sans arrondi** : `{ "x": -1265.42, "y": -812.77, "center": [-1266.28861003861, -811.585365853658], "zoom": 5 }`. `x`, `y` = le **repère** du bien ; `center` = le **centre de la vue** que le catalogue réaffiche ; `zoom` = entier de 1 à 5. `null` = bien sans repère. Pas de colonnes `x` / `y` à part |
| `commercialMode` | enum `rental \| sale \| both`, `both` par défaut | |
| `rentalPrice`, `salePrice` | `integer`, `0` par défaut | 0 = « non concerné » (le mode ne comprend pas ce prix). Pas de `factoryPrice` |
| `isOnline` | `boolean`, `true` par défaut | visible dans le catalogue |
| `isAvailable` | `boolean`, `true` par défaut | achetable ou louable |
| `createdAt`, `updatedAt`, `deletedAt` | helper `timestamps` | suppression douce |

**`property_photos`** (liaison ordonnée, plusieurs photos par bien) : `id` (UUID), `propertyId` (clé étrangère `cascade`), `mediaId` (clé étrangère vers `medias`, `cascade`), `position` (entier, 1 = en premier), **`isCover`** (`boolean`, `false` par défaut : la couverture du bien), `...timestamps` (donc **suppression douce**). Index unique partiel sur `(propertyId, mediaId)` là où `deletedAt` est nul (un média ne figure qu'une fois parmi les photos actives ; une photo retirée libère sa place) ; index sur `(propertyId, position)` ; **pas d'unicité sur `position`** (réordonner crée des doublons transitoires) ; **index unique partiel sur `(propertyId)` là où `isCover` est vrai et `deletedAt` nul** (une seule couverture active par bien).

**Contraintes `check`** (la base reste cohérente même sans passer par le service) :

- coffre : `chestCapacity > 0` si et seulement si `chestType = 'chest'`, et `0` sinon ;
- commercialisation : `rental` impose `salePrice = 0` et `rentalPrice > 0`, `sale` impose l'inverse, `both` impose les deux prix `> 0` ;
- photos : une photo retirée n'est plus la couverture (`property_photos_cover_active_check`).

Aucun `check` pour le repère : `mapView` est complet ou nul.

**Décidé le 18 et le 19/10/2026, à la demande :**

- **Coffre à trois états** (enum + capacité, pas un booléen : il n'en porte que deux).
- **Couverture choisie à part**, « plus simple pour les utilisateurs » : elle n'est pas forcément la première photo. Décidé d'abord en colonne `properties.coverMediaId`, **remplacée le 19/10/2026 par `property_photos.isCover`** (migration `0009`) : la couverture est un état de la photo, la table `properties` n'a plus de lien vers `medias`, et un seul endroit dit quelle photo est la couverture.
- **Photos en suppression douce, définitive au bout de 30 jours.**
- **Nom de bien non unique** : des doublons sont acceptés.
- **Caractéristiques : plus tard** (voir « Prochaines features »).
- **Repère et vue de la carte : une seule colonne `jsonb` `mapView`**, sans arrondi (« exactement ce que renvoie la carte »).
- **Mode de commercialisation : `rental | sale | both`** (et non `rent`).
- `tagline` pour l'accroche, `chestType` / `chestCapacity` pour le coffre, `salePrice` pour le prix de vente ; pas de `createdBy`, pas de `factoryPrice` ; `isPrestige` est une **catégorie** (« Prestige »), pas une colonne ; les « biens d'exception » auront leur table de liaison.

## Pourquoi

- **Enum + capacité** : trois états explicites et lisibles dans la base, un `check` qui interdit « sur demande, 500 kg » ou « avec coffre, 0 kg ». Un booléen nullable ferait porter un sens métier au `NULL`.
- **Mode stocké en plus des zéros** : le 0 dit « non concerné », le mode dit pourquoi. Le `check` les tient d'accord.
- **`mapView` en `jsonb`, repère compris** : tout ce que dit la carte (où est le bien, comment elle est cadrée) s'écrit et se lit d'un bloc ; objet complet ou colonne nulle, donc plus de règle à contrôler. Contrepartie : pas de colonnes typées ni de `check` sur les coordonnées (la validation reste celle de Zod). **Une recherche « biens proches de… » reste possible** : distance euclidienne sur `(map_view->>'x')::float8` et `(map_view->>'y')::float8` (la carte est plane, en coordonnées du jeu) ; vérifié sur une base de test. À cette échelle un parcours complet suffit. Si la table grossit : un index d'expression `gist` sur `point(x, y)` (opérateur `<->` pour les plus proches, sans PostGIS), ou deux colonnes générées (`generatedAlwaysAs`) lues dans le `jsonb`, ajoutées plus tard par une migration sans toucher au code de l'app. Il faut viser `x` et `y` (le repère), pas `center`.
- **`restrict` sur le type et la catégorie** : ils ne se suppriment qu'en douce, et un `set null` est impossible sur une colonne non nulle.
- **Suppression douce des photos sur 30 jours, nom non unique** : raisons non consignées.

## Règles

- **Les photos sont une feature à part** (`property-photos`, voir [photos-des-biens.md](photos-des-biens.md)) : la couverture, l'ordre, le retrait, la restauration et la purge y sont tenus. `properties` l'appelle (création avec ses photos, lecture du bien avec les siennes) ; elle n'appelle jamais `properties` (elle lit la ligne du bien, rien de plus).
- **Un bien en ligne a toujours une photo** : on ne retire pas la dernière photo d'un bien en ligne (409), et on ne met pas en ligne un bien sans photo, donc sans couverture (409).
- **Prix** : 0 = non concerné ; `rental` met `salePrice` à 0, `sale` met `rentalPrice` à 0, `both` exige les deux, et un prix demandé est supérieur à 0. Le service normalise (le prix hors mode part à 0), comme le `check`.
- **Coffre** : une capacité sans « avec coffre » part à 0 ; « avec coffre » exige une capacité supérieure à 0.
- **Modification partielle** : le service reconstitue le bien entier, applique les champs envoyés, et **revalide l'ensemble** (changer de mode remet l'autre prix à 0, repasser en « location et vente » exige le prix qui était à 0). La couverture et les photos ne passent pas par là.
- **Création avec photos** : le bien est écrit, puis ses photos attachées par la feature `property-photos` ; si cet ajout échoue, **le bien créé est supprimé en douce** (pas de bien sans ses photos). Créer avec des photos demande donc `property:create` **et** `property:update` (les photos se gèrent avec les droits du bien).
- **Type et catégorie** : un id inconnu dans le corps est une erreur de saisie (400), pas un 404. La vérification passe par les services de ces features (donc `property-type:read` et `property-category:read`).
- **Pas de `Conflict` sur le nom** : un double envoi accidentel du formulaire créerait deux biens identiques ; le bouton est verrouillé pendant l'envoi.
- **Mise en ligne et disponibilité** sont indépendantes (aucune ne force l'autre).

## Prochaines features

- **Caractéristiques d'un bien** (liste de paires nom / valeur, table enfant liée à `properties`) : reportée à la demande, aucun écran ne la porte pour l'instant. À trancher avec sa maquette : table enfant libre ou catalogue partagé plus table de liaison ; une valeur ou plusieurs (`value` plutôt que `values`, mot-clé SQL) ; une colonne `position` pour l'ordre. `isFurnished` reste une colonne (c'est une pastille de l'aperçu).
- **Biens proches d'une position** : possible sur `mapView` (voir plus haut), pas demandé encore.
- **Purge à 30 jours** : la méthode existe (`purgeExpired`), rien ne l'appelle (voir [photos-des-biens.md](photos-des-biens.md)).

## Où dans le code

- Schémas : `database/drizzle/schemas/properties.ts`, `property-photos.ts` (types `PropertiesSqlInfer` / `PropertiesSqlInsert`, `PropertyPhotosSqlInfer` / `PropertyPhotosSqlInsert`) ; migrations générées `0008_properties_photos.sql` puis `0009_photo_cover.sql` (couverture déplacée de `properties` vers `property_photos` ; **pas appliquées à la base de dev** : `pnpm db:migrate`).
- Features : `features/properties/` (`dto/`, `entities/`, `repositories/`, `services.ts`, `tests/`) et `features/property-photos/` (idem).
- Routes : `app/api/v1/(properties)/` (`properties`, `property`, `property/[id]`) et `app/api/v1/(property-photos)/` (voir [photos-des-biens.md](photos-des-biens.md)), tests dans leurs `tests/`.
- Le schéma Zod `features/properties/dto/schema.ts` est partagé avec le formulaire (une seule source de vérité). **Renommages faits le 19/10/2026** dans le DTO, le formulaire, le mock et les tests : `summary` en `tagline`, `storageType` / `storageCapacity` en `chestType` / `chestCapacity` (0 au lieu de `null`), `sellingPrice` en `salePrice`. Le mode reste `rental`.
- Le DTO de création reçoit `photos: [{ id: <id du média>, isCover? }, …]` (au plus une couverture ; sans elle, la première) ; le bien rendu porte `photos` (feature `property-photos`), chacune avec son `isCover`. La modification ne porte pas sur les photos.

## Points ouverts

- **Brancher le formulaire sur l'API** (`NEXT_PUBLIC_USE_PROPERTIES_MOCK=false`) : les routes existent, mais un bien demande au moins une photo, donc l'envoi des fichiers (Uppy, URL pré-signées, feature `storage` qui crée les lignes `medias`) doit exister d'abord. Sans `storage`, une photo n'a pas d'`url` : le front n'a que le nom.
- **Couverture choisie à part** : la maquette de l'étape 4 (« la première porte la pastille Couverture ») et le formulaire sont à mettre à jour, par exemple une action « Définir comme couverture » sur chaque photo, la première envoyée l'étant par défaut.
- **Purge à 30 jours** : mécanisme (le projet n'a aucun planificateur : route protégée appelée par un cron, script, `pg_cron`), portée (les photos seules, ou toute ligne supprimée en douce) et usage (une « corbeille » où l'on restaure, ou un simple délai de sécurité avant le nettoyage S3).
- **Plafond de photos par bien** (30) : plafond technique, pas une règle de la maquette ; à confirmer.
- **Cadre du catalogue** : à centre et zoom égaux, une carte plus petite montre moins de terrain. Si l'agent a déplacé la vue loin du repère, le repère peut sortir du cadre du catalogue ; le front pourrait retomber sur la vue centrée sur le repère quand il n'est pas visible (côté front).
- **Un bien dont le type est masqué** (`isVisible = false`) apparaît-il au catalogue ? Règle de lecture publique, à écrire avec la page du catalogue.
- **Reprise des biens de la V1** : non par défaut (pas de colonne `legacyId`).
- **Lecture publique** : le catalogue sans compte devra lister les biens en ligne ; `collections` exige `property:read` et ne convient pas. Une méthode de lecture publique est à ajouter avec la page du catalogue.
