# Médias (fichiers)

Table en place, service S3 (`storage`) en place, feature `medias` en place (pas encore appelée par la route d'envoi) · 17/10/2026, mis à jour le 20/10/2026 · `database/drizzle/schemas/medias.ts`

## Décision

- **Une seule table `medias`** pour tous les fichiers de l'app (photos d'employés, images de
  biens, galerie, documents). Une entité qui a besoin d'un fichier garde une clé étrangère vers
  `medias.id` ; elle n'a pas sa propre table de fichiers.
- Colonnes : `id`, `originalName` (nom envoyé), `size` (**octets**, `bigint` lu comme un
  nombre : un `integer` plafonne à 2 Gio), `mimetype` (`image/jpeg`), `extension` (sans point,
  minuscules : `jpg`), `key` (clé de l'objet S3, **unique**), plus `...timestamps` (suppression
  douce, comme les autres tables métier).
- Première entité branchée : `employees.photoId` → `medias.id` (FK `set null` : retirer le
  média délie la photo, la fiche reste).

## Pourquoi

- Un seul endroit pour les métadonnées de fichier (taille, type, clé) et pour retrouver ou
  nettoyer les objets S3, au lieu d'une table de photos par entité.
- On stocke la **clé d'objet**, jamais l'URL : l'URL se signe (ou se publie) à la lecture selon
  la visibilité de l'entité (bien publié ou non).

## Règles

- Une entité référence un média par `<nom>Id` (nullable si le fichier est facultatif),
  `onDelete: "set null"`. Plusieurs entités peuvent pointer vers des médias différents ; une
  entité à plusieurs fichiers (galerie) passera par une table de liaison.
- `extension` et `mimetype` viennent du fichier reçu, pas du nom saisi.
- Un média supprimé en douce (`deletedAt`) doit aussi disparaître du stockage S3 : à faire
  par la feature `storage`.

## Où dans le code

- `database/drizzle/schemas/medias.ts` (types `MediasSqlInfer` / `MediasSqlInsert`).
- Migration `0002_employees_medias.sql`.
- `features/medias/` (20/10/2026) : le service, décrit ci-dessous. `features/storage/` : le fichier sur S3.

## Feature `medias` (20/10/2026)

`MediasServicesImpl` (`features/medias/services.ts`) a sept méthodes :

| Méthode | Rôle |
|---|---|
| `create(dto)` | enregistre un fichier **déjà écrit** sur S3 : `{ originalName, size, mimetype, extension, key }` → `Media`. `Conflict` (409) si la clé est prise |
| `getById(id)` | le média, `NotFound` s'il n'existe pas ou est supprimé |
| `getByKey(key)` | idem, par la clé de l'objet S3 |
| `delete(id)` | retire l'objet de S3, puis supprime la ligne (suppression douce). `NotFound` |
| `deleteMany({ ids })` | idem pour 1 à 100 ids, résultat `{ success, fail }` fichier par fichier (`convention-api.md` §4.1) |
| `deleteByKey(key)` | comme `delete`, à partir de la clé (celle que la route d'envoi rend au navigateur). `NotFound` |
| `deleteManyByKeys({ keys })` | comme `deleteMany`, à partir de 1 à 100 clés ; dans le résultat, `success` et `fail.id` sont des **clés** (ce que l'appelant a donné) |

- **Transverse, comme `storage`** : pas de ressource RBAC, aucune permission. Chaque méthode exige une
  **session** (`requireUser`, 401 sinon) ; le droit de rattacher ou de retirer un fichier se contrôle dans la
  feature qui l'appelle (`property:update`…). Pas de route API.
- **`key` est unique à vie** : la contrainte compte aussi les lignes supprimées en douce. `create` insère avec
  `ON CONFLICT (key) DO NOTHING` (atomique : deux envois simultanés de la même clé ne passent pas tous les
  deux), donc la clé d'un média supprimé ne se réutilise pas. Les clés sont horodatées
  (`photos/{timestamp}.{ext}`), le cas ne se présente pas en pratique. La clé suit la règle de `storage`
  (`storageKeySchema`, une seule définition).
- **Le média ne porte pas d'adresse** : `Media` = métadonnées seulement. L'URL se demande à
  `StorageServicesImpl.presign` (ou se publie) selon la visibilité de l'entité qui l'affiche, un point encore
  ouvert plus bas.
- **Supprimer = fichier S3 d'abord, ligne ensuite.** Si S3 refuse, la ligne reste (502/503 pour `delete`,
  `fail` avec la raison du stockage pour `deleteMany`) et l'appel se rejoue : `remove` est idempotent. Dans
  l'ordre inverse, un échec de S3 laisserait un objet sans ligne, que plus rien ne retrouve. Contrepartie : si
  la base échoue juste après que S3 a retiré le fichier, la ligne pointe vers un objet absent jusqu'au rejeu.
  La suppression est **définitive pour le fichier** (la ligne, elle, reste en base avec `deletedAt`) : il
  n'y a pas de restauration d'un média.

## Points ouverts

- **Qui appelle `create`** : la route d'envoi (`app/api/v1/(uploads)/upload/utils.ts`, voir
  [reception-des-fichiers.md](reception-des-fichiers.md)) écrit sur S3 mais son `saveMediasInDb` n'est encore
  qu'un stub (`console.log`) : il reste à le brancher sur `MediasServicesImpl.create`, **uniquement pour les
  fichiers que `putMany` a réellement écrits** (`success`), pas pour toute la demande. Les lignes `medias`
  sont donc encore à créer en pratique.
- **Visibilité** : un média est-il public ou signé ? Aujourd'hui rien ne le dit (pas de colonne) ;
  la visibilité suit l'entité qui le référence.
- **Dimensions** (largeur / hauteur pour les images) et **recadrage 3:4** : absents du modèle.
- Un média orphelin (plus aucune entité ne le référence) n'est pas détecté.
