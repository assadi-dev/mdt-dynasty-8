# Médias (fichiers)

Table en place, service S3 (`storage`) en place, lignes `medias` à créer · 17/10/2026, mis à jour le 19/10/2026 · `database/drizzle/schemas/medias.ts`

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
- Pas encore de feature `medias` / `storage` : elles se créent avec le premier upload.

## Points ouverts

- **Qui crée la ligne** : le service S3 (`features/storage`, voir [stockage-s3.md](stockage-s3.md)) écrit
  (`put`), signe (`presign`) et retire (`remove`) des objets, mais ne crée aucune ligne ; qui la crée (à la
  demande de signature, ou à la confirmation de l'envoi) reste à définir. La réception d'un fichier (`features/uploads`, cf. [reception-des-fichiers.md](reception-des-fichiers.md)) rend déjà de quoi la remplir (`key`, `originalName`, `size`, `mimetype`, `extension`) mais le fichier reste sur le disque du serveur.
- **Visibilité** : un média est-il public ou signé ? Aujourd'hui rien ne le dit (pas de colonne) ;
  la visibilité suit l'entité qui le référence.
- **Dimensions** (largeur / hauteur pour les images) et **recadrage 3:4** : absents du modèle.
- Un média orphelin (plus aucune entité ne le référence) n'est pas détecté.
