# Table `properties` (modèle de données)

Proposée, validée en grande partie, schéma pas encore généré · 18/10/2026, mis à jour le 19/10/2026 · à venir : `database/drizzle/schemas/properties.ts` et `property-photos.ts`, puis `features/properties/`

## Décision

**`properties`**

| Colonne | Type | Remarque |
|---|---|---|
| `id` | `text` (UUID), clé primaire | |
| `name` | `text` non nul | **pas unique**, doublons acceptés |
| `typeId`, `categoryId` | `text` non nuls, clés étrangères vers `property_types` / `property_categories` (`restrict`) | |
| `tagline` | `varchar(50)` non nul | l'accroche, **nom validé le 19/10** (aujourd'hui `summary` dans le code) |
| `description` | `text` non nul, `''` par défaut | |
| `isFurnished` | `boolean`, `false` par défaut | |
| `chestType` | enum `none \| onRequest \| chest`, `none` par défaut | « Pas de coffre », « Sur demande », « Avec coffre » |
| `chestCapacity` | `integer`, `0` par défaut | en kg |
| `address` | `text` non nul | |
| `mapView` | `jsonb` nullable | **toutes les valeurs de la carte dans un seul objet**, tel que la carte les renvoie, **sans arrondi** : `{ "x": -1265.42, "y": -812.77, "center": [-1266.28861003861, -811.585365853658], "zoom": 5 }`. `x`, `y` = le **repère** du bien (coordonnées du jeu) ; `center` = le **centre de la vue** que le catalogue réaffiche (`[x, y]`) ; `zoom` = entier de 1 à 5. `null` = bien sans repère. Pas de colonnes `x` / `y` à part. Nom et forme décidés le 19/10 |
| `commercialMode` | enum `sale \| rent \| both`, `both` par défaut | « Location » devient `rent` (aujourd'hui `rental`) |
| `rentalPrice`, `salePrice` | `integer`, `0` par défaut | 0 accepté : « non concerné ». **`salePrice` (validé le 19/10)** : c'est `sellingPrice` dans le code aujourd'hui. Pas de `factoryPrice` |
| `isOnline` | `boolean`, `true` par défaut | visible dans le catalogue |
| `isAvailable` | `boolean`, `true` par défaut | achetable ou louable |
| `coverMediaId` | `text` nullable, clé étrangère vers `medias` (`set null`) | **gardée** ; pas forcément la première photo |
| `createdAt`, `updatedAt`, `deletedAt` | helper `timestamps` | |

**`property_photos`** (table de liaison, plusieurs photos par bien) : `id` (UUID), `propertyId` (clé
étrangère `cascade`), `mediaId` (clé étrangère vers `medias`), `position` (entier, 1 = en premier),
`...timestamps` (donc **suppression douce**). Index unique partiel sur `(propertyId, mediaId)` là où
`deletedAt` est nul ; pas d'unicité sur `position` (réordonner crée des doublons transitoires).

**Contraintes `check`** (la base reste cohérente même sans passer par le service) :

- (aucun `check` pour le repère : `mapView` est complet ou nul, donc « les deux coordonnées ou aucune » est
  structurel) ;
- coffre : `chestCapacity > 0` si et seulement si `chestType = 'chest'`, et `0` sinon ;
- commercialisation : `rent` impose `salePrice = 0` et `rentalPrice > 0`, `sale` impose l'inverse,
  `both` impose les deux prix `> 0`.

**Décidé le 18/10/2026, à la demande :**

- **Coffre à trois états** (enum + capacité, pas un booléen : il n'en porte que deux).
- **`coverMediaId` gardée**, parce que c'est « plus simple pour les utilisateurs » : la couverture se
  choisit à part, elle n'est pas forcément la première photo.
- **Photos en suppression douce, définitive au bout de 30 jours.**
- **Nom de bien non unique** : des doublons sont acceptés.
- **Caractéristiques : plus tard** (voir « Prochaines features »).
- **Repère et vue de la carte : une seule colonne `jsonb` nommée `mapView`**, `{ x, y, center, zoom }`,
  **sans arrondi** (« exactement ce que renvoie la carte »). Elle remplace les colonnes `x` et `y`, et les
  trois colonnes `map_center_x`, `map_center_y`, `map_zoom` que prévoyaient `decisions/biens.md` et le
  commentaire du schéma Zod. **Ça annule la décision des « deux décimales »** (`roundCoordinate`).
- Pas de `createdBy` ; prix à 0 acceptés ; mode de commercialisation en enum.

## Pourquoi

- **Enum + capacité** : trois états explicites et lisibles dans la base, un `check` qui interdit
  « sur demande, 500 kg » ou « avec coffre, 0 kg ». Un booléen nullable ferait porter un sens métier au
  `NULL`.
- **Mode stocké en plus des zéros** : le 0 dit « non concerné », le mode dit pourquoi. Le `check` les
  tient d'accord.
- **`mapView` en `jsonb`, repère compris** : tout ce que dit la carte (où est le bien, comment elle est
  cadrée) s'écrit et se lit d'un bloc ; objet complet ou colonne nulle, donc plus de règle à contrôler.
  Contrepartie : pas de colonnes typées ni de `check` sur les coordonnées (la validation reste celle de
  Zod). **Une recherche « biens proches de… » reste possible** : distance euclidienne sur
  `(map_view->>'x')::float8` et `(map_view->>'y')::float8` (la carte est plane, en coordonnées du jeu) ;
  à cette échelle un parcours complet suffit. Si la table grossit : un index d'expression `gist` sur
  `point(x, y)` (opérateur `<->` pour les plus proches, sans PostGIS), ou deux colonnes générées
  (`generatedAlwaysAs`) lues dans le `jsonb`, ajoutées plus tard par une migration sans toucher au code de
  l'app. Il faut viser `x` et `y` (le repère), pas `center`.
- **`restrict` sur le type et la catégorie** : ils ne se suppriment qu'en douce, et un `set null` est
  impossible sur une colonne non nulle.
- **Suppression douce des photos sur 30 jours, nom non unique** : raisons non consignées.

## Règles (à tenir par le service)

- **La couverture est l'une des photos actives du bien.** Pas de clé étrangère composite pour le garantir :
  elle serait circulaire avec `property_photos`, et la suppression douce la contournerait. Retirer la
  photo qui sert de couverture désigne la suivante par `position` ; la couverture n'est nulle que s'il ne
  reste aucune photo. Un bien en ligne a toujours une couverture.
- **Retirer une photo la supprime en douce** ; le fichier S3 reste pendant les 30 jours. Remettre le même
  média dans ce délai relève la ligne (restauration) au lieu d'en créer une.
- **Au bout de 30 jours** : suppression de la ligne `property_photos`, puis du média (ligne et objet S3)
  s'il n'est plus référencé. Mécanisme à définir (points ouverts).
- **Le repère et la vue vont ensemble** : sans coordonnées, `mapView` est nul ; avec, il porte aussi le
  centre et le zoom. Le front remplit `center` et `zoom` dès que la carte les renvoie (centrage de départ
  compris) ; le catalogue les affiche telles quelles (`viewport` de `GtaMap`).
- **Prix** : 0 = non concerné ; `rent` met `salePrice` à 0, `sale` met `rentalPrice` à 0, `both` exige
  les deux (voir le `check`). La saisie reste en mémoire dans le formulaire, comme aujourd'hui.
- **Pas de `Conflict` sur le nom.** Un double envoi accidentel du formulaire créerait deux biens
  identiques : le bouton est verrouillé pendant l'envoi.
- **Mise en ligne et disponibilité** sont indépendantes (aucune ne force l'autre).

## Prochaines features

- **Caractéristiques d'un bien** (liste de paires nom / valeur, table enfant liée à `properties`) :
  reportée à la demande, aucun écran ne la porte pour l'instant. À trancher avec sa maquette : table
  enfant libre ou catalogue partagé plus table de liaison ; une valeur ou plusieurs (`value` plutôt que
  `values`, mot-clé SQL) ; une colonne `position` pour l'ordre. `isFurnished` reste une colonne (c'est
  une pastille de l'aperçu).
- **Purge à 30 jours** des photos retirées, avec la feature `storage` (objets S3).

## Où dans le code

- Pas encore de schéma Drizzle ni de migration pour `properties`.
- **Déjà fait côté front** (commit `f974651`) : `GtaMap` accepte `viewport` (vue de départ) et
  `onViewChange` (vue remontée à chaque déplacement), le formulaire porte `mapView` (`PropertyMapViewSchema`
  dans `features/properties/dto/schema.ts`), tests compris. **Format `{ x, y, center, zoom }` sans arrondi
  appliqué le 19/10/2026** au schéma Zod, au formulaire (champs X / Y liés à `mapView.x` / `mapView.y`),
  au mock et aux tests ; plus de champs `x` ni `y` à part.
- Aujourd'hui : `features/properties/dto/schema.ts` (Zod) et `mocks/properties.mock.ts`, avec les anciens
  noms. **À renommer avec la feature** : `summary` en `tagline`, `storageType` en `chestType`,
  `storageCapacity` en `chestCapacity` (0 au lieu de `null`), `sellingPrice` en `salePrice`, le mode `rental` en
  `rent` ; les `photos`
  d'entrée deviennent des ids de médias, plus un id de couverture.

## Points ouverts

- **Cadre du catalogue** : à centre et zoom égaux, une carte plus petite montre moins de terrain. Si
  l'agent a déplacé la vue loin du repère, le repère peut sortir du cadre du catalogue ; le front pourrait
  retomber sur la vue centrée sur le repère quand il n'est pas visible (côté front).
- **Couverture choisie à part** : la maquette de l'étape 4 (« la première porte la pastille
  Couverture ») et le formulaire sont à mettre à jour, par exemple une action « Définir comme couverture »
  sur chaque photo, la première envoyée l'étant par défaut.
- **Purge à 30 jours** : portée (les photos seules, ou toute ligne supprimée en douce), mécanisme (le projet
  n'a aucun planificateur : route protégée appelée par un cron, script, `pg_cron`) et usage (une
  « corbeille » où l'on restaure, ou un simple délai de sécurité avant le nettoyage S3).
- **Brancher le formulaire sur l'API** : exige la feature `storage` (Uppy, URL pré-signées), puisqu'un
  bien demande au moins une photo.
- **Un bien dont le type est masqué** (`isVisible = false`) apparaît-il au catalogue ? Règle de lecture
  publique, à écrire avec la page du catalogue.
- **Reprise des biens de la V1** : non par défaut (pas de colonne `legacyId`).
- **`isPrestige` de la V1** : pas de colonne, **c'est une catégorie** (« Prestige » dans
  `property_categories`) ; les « biens d'exception » auront leur table de liaison.
