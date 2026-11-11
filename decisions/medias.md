# Médias (fichiers)

Table en place, service S3 (`storage`) en place, feature `medias` en place (appelée par la route d'envoi, et par la route de lecture `GET /api/v1/media`) · 17/10/2026, mis à jour le 23/10/2026 · `database/drizzle/schemas/medias.ts`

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
- Un média supprimé en douce (`deletedAt`) doit aussi disparaître du stockage S3 : c'est **l'appelant**
  qui le retire (`StorageServicesImpl.remove` / `removeMany`), la feature `medias` ne le fait pas (cf. plus bas).

## Où dans le code

- `database/drizzle/schemas/medias.ts` (types `MediasSqlInfer` / `MediasSqlInsert`).
- Migration `0002_employees_medias.sql`.
- `features/medias/` (20/10/2026) : le service, décrit ci-dessous. `features/storage/` : le fichier sur S3.

## Feature `medias` (20/10/2026)

`MediasServicesImpl` (`features/medias/services.ts`) a neuf méthodes :

| Méthode | Rôle |
|---|---|
| `create(dto)` | enregistre un fichier **déjà écrit** sur S3 : `{ originalName, size, mimetype, extension, key }` → `Media`. `Conflict` (409) si la clé est prise |
| `getById(id)` | le média, `NotFound` s'il n'existe pas ou est supprimé |
| `getByKey(key)` | idem, par la clé de l'objet S3 |
| `delete(id)` | supprime la ligne (suppression douce), **sans toucher à S3**. `NotFound` |
| `deleteMany({ ids })` | idem pour 1 à 100 ids, résultat `{ success, fail }` média par média (`convention-api.md` §4.1) ; un id inconnu ou déjà supprimé est en `fail` |
| `deleteByKey(key)` | comme `delete`, à partir de la clé (celle que la route d'envoi rend au navigateur). `NotFound` |
| `deleteManyByKeys({ keys })` | comme `deleteMany`, à partir de 1 à 100 clés ; dans le résultat, `success` et `fail.id` sont des **clés** (ce que l'appelant a donné) |
| `deleteWithFileByKey(key)` | **avec le fichier** : vérifie qu'il existe dans le stockage, le retire, puis supprime la ligne. `NotFound` |
| `deleteManyWithFilesByKeys({ keys })` | idem pour 1 à 100 clés, résultat `{ success, fail }` par clé |

- **Transverse, comme `storage`** : pas de ressource RBAC, aucune permission. Chaque méthode exige une
  **session** (`requireUser`, 401 sinon) ; le droit de rattacher ou de retirer un fichier se contrôle dans la
  feature qui l'appelle (`property:update`…). Pas de route API.
- **`key` est unique à vie** : la contrainte compte aussi les lignes supprimées en douce. `create` insère avec
  `ON CONFLICT (key) DO NOTHING` (atomique : deux envois simultanés de la même clé ne passent pas tous les
  deux), donc la clé d'un média supprimé ne se réutilise pas. Les clés sont horodatées
  (`{dossier}/{timestamp}.{ext}`, `photos/decorators/…`, `photos/properties/…`), le cas ne se présente pas en pratique. La clé suit la règle de `storage`
  (`storageKeySchema`, une seule définition).
- **Le média ne porte pas d'adresse** : `Media` = métadonnées seulement. L'URL se demande à
  `StorageServicesImpl.presign` (ou se publie) selon la visibilité de l'entité qui l'affiche, un point encore
  ouvert plus bas.
- **Les quatre suppressions simples n'agissent que sur la table `medias`** (20/10/2026) (`delete`,
  `deleteMany`, `deleteByKey`, `deleteManyByKeys`) font une seule requête `UPDATE … RETURNING` : elles ne lisent
  pas la ligne avant, n'appellent pas `StorageServicesImpl` et ne savent pas si le fichier existe sur S3. Un
  id ou une clé inconnu, ou déjà supprimé, est un `NotFound` (une seule suppression) ou un `fail` (plusieurs).
  **L'appelant retire le fichier du stockage** (`StorageServicesImpl.remove` / `removeMany`), avant ou après
  selon son besoin ; s'il l'oublie, l'objet reste sur S3 sans ligne pour le retrouver. Jusqu'au 20/10 la
  suppression retirait S3 d'abord puis la ligne : abandonné pour garder la feature indépendante du stockage.
- **`deleteWithFileByKey` et `deleteManyWithFilesByKeys` touchent au stockage** (20/10/2026), dans cet ordre :
  1. la clé doit être celle d'un **média enregistré** (sinon `NotFound` / `fail` « Fichier introuvable. »,
     le stockage n'est pas appelé : on ne retire pas du bucket une clé sans média) ;
  2. le fichier doit **exister dans le stockage** (`StorageServicesImpl.exists` / `existsMany`, un `HeadObject`
     par clé) : un fichier absent n'est pas retiré en silence, c'est une erreur (« Le fichier est introuvable
     dans le stockage. ») et **la ligne reste**. Pour nettoyer une ligne dont le fichier a disparu, c'est
     `deleteByKey` (table seule) ;
  3. le fichier est retiré (`remove` / `removeMany`) ;
  4. **puis seulement** la ligne est supprimée (une requête pour les clés réellement retirées).
  Si le stockage refuse ou ne répond pas, la ligne reste et l'appel se rejoue (`remove` est idempotent). Dans
  l'ordre inverse, un échec du stockage laisserait un objet sans ligne pour le retrouver. Pour plusieurs clés,
  un fichier absent ou refusé est en `fail` sans faire échouer les autres ; seule une vérification qui ne peut
  pas se faire (stockage injoignable) lève, avant tout changement. Contrepartie : si la base échoue juste après
  que le stockage a retiré le fichier, la ligne pointe vers un objet absent jusqu'au rejeu.
- La suppression de la ligne est **sans retour** : pas de restauration d'un média, et sa clé reste réservée.

## Qui choisit l'id et la clé : le serveur (20/10/2026)

L'`id` d'un média (`crypto.randomUUID()` en base) et sa `key` (`{dossier}/{timestamp}.{ext}`, par exemple `photos/decorators/1760875200000.jpg` ; dossier et extension
décidés par le serveur) ne viennent **jamais du front**, qui ne fait que renvoyer ce qu'il a reçu. L'écriture
sur S3 précède la création de la ligne et **remplace** un objet existant sans rien dire : une clé ou un id
choisis par le navigateur permettraient d'écraser le fichier d'un autre média (une photo publiée, par
exemple), la contrainte d'unicité de `key` ne refusant la ligne qu'après coup. Même règle pour l'id d'un bien
(généré à la création). Le seul usage d'un identifiant tiré par le front serait une **clé d'idempotence**
(dédoublonner un renvoi), jamais une clé primaire ; pas nécessaire aujourd'hui, le bouton est désactivé
pendant l'envoi.

## Lire le fichier : `GET /api/v1/media?key=…` (23/10/2026)

Une route dédiée rend le **contenu** d'un fichier à partir de sa clé (`app/api/v1/(medias)/media/route.ts`) : elle
retrouve la ligne `medias` (le **type** à annoncer, le nom), lit l'objet dans le stockage et le **renvoie en flux**.
Pas de JSON, c'est l'exception à la forme des routes (les erreurs, elles, restent du JSON : 400 clé refusée, 401
sans session, 404 clé inconnue ou fichier absent du stockage, 416 plage hors du fichier).

- **Pensée pour les gros fichiers (vidéos), par morceaux.** Le contenu n'est jamais chargé en mémoire : le corps de S3
  (`GetObject`) est tiré en flux Web et passe tel quel à la réponse. Un en-tête `Range: bytes=0-1048575` donne un
  **`206 Partial Content`** de cette plage seule (`Content-Range`, `Content-Length` du morceau), c'est ce qui permet
  à un `<video>` de démarrer, d'avancer et de reprendre sans tout télécharger. Plages gérées : `a-b`, `a-` (jusqu'à
  la fin), `-n` (les n derniers octets) ; une fin au-delà du fichier est tronquée par S3 (comportement HTTP). Un
  `Range` illisible (autre unité, plusieurs plages, fin avant début) est **ignoré** : le fichier part entier (200), comme
  le veut HTTP. Une plage hors du fichier répond 416. `Accept-Ranges: bytes` est toujours annoncé.
- **Annulation** : le signal de la requête est passé à S3 ; un client qui quitte la vidéo coupe la lecture.
- **Pas d'URL signée.** Le serveur lit avec ses propres identifiants (`GetObject`) : l'adresse d'une photo devient stable
  (`/api/v1/media?key=photos/….webp`), sans expiration (plus de photo cassée après 15 minutes) et sans exposer le
  stockage. Choix à confirmer : la demande parlait de « presign » ; lire par `GetObject` rend le même flux sans
  signer une adresse pour la rappeler aussitôt depuis le serveur. `presign` reste pour les envois directs du navigateur.
- **Accès : publique pour ce que le catalogue affiche (28/10/2026)** (`MediasServices.getFileByKey`). **Avec une session**,
  tout média se lit (aucune permission). **Sans compte**, seuls les médias **publics** : une **photo active d'un bien en
  ligne** (`PropertyPhotosServicesImpl.isPublic`, `property_photos` ⨝ `properties.is_online`, bien et photo non supprimés).
  Tout autre fichier (photos des employés, documents des clients à venir, photos d'un bien hors ligne) répond **401**, **comme
  une clé inconnue** : rien n'indique à un visiteur quelles clés existent. Le catalogue public et le back-office utilisent
  donc la **même adresse** (`/api/v1/media?key=`). **Pourquoi pas « tout public »** : les clés sont `{dossier}/{timestamp}.{ext}`,
  des horodatages qu'un visiteur peut énumérer ; une route sans filtre aurait exposé tout `medias`. Une photo qui passe hors
  ligne (ou qu'on retire) redevient privée tout de suite. **31/10/2026** : la photo d'un décorateur non supprimé est aussi
  publique (`DecoratorsServicesImpl.isPublicPhoto`, la liste des décorateurs est publique), et le contrôle, absent du code
  jusque-là (tout fichier se lisait sans compte), est rétabli — cf. `decisions/decorateurs.md`. Une **nouvelle source publique** (galerie) s'ajoute à
  `isPublicMedia` (`features/medias/services.ts`). Le proxy ne protège pas la route (il ne garde que `/dashboard`).
  **À faire côté performance** : `Cache-Control` reste `private` (même chemin pour un fichier réservé et pour une photo
  publique) ; un cache public (CDN) pour les photos publiques demanderait de faire dire `isPublic` au service. Pas de limite de
  débit sur cette route (elle lit S3 pour n'importe quel visiteur).
- **En-têtes** : `Content-Type` = `medias.mimetype` ; `Content-Disposition: inline` avec le nom encodé (RFC 5987) ;
  `ETag` de S3 ; `Cache-Control: private, max-age=86400` (une clé n'est jamais réutilisée, son contenu ne change pas) ;
  `X-Content-Type-Options: nosniff` et `Content-Security-Policy: sandbox` : un fichier envoyé par un utilisateur ne
  s'exécute jamais, même si son type stocké était trompeur.
- **Code** : `StorageServices.read({ key, range? }, signal?)` (`features/storage` : `GetObject`, `InvalidRange` → 416,
  clé absente → 404), `MediasServices.getFileByKey({ key, range? }, signal?)` (`features/medias`), nouvelle erreur
  `RangeNotSatisfiable` (`core/http/http-errors.ts`, 416). Vérifié sur le MinIO du projet : fichier de 3 Mio lu en
  entier, en morceau du milieu, jusqu'à la fin, en suffixe, plage tronquée, plage hors du fichier (416), clé absente
  (404), annulation du flux.
- **Branchée sur les photos des biens (28/10/2026)** : `property-photos` rend `/api/v1/media?key=…` comme `url`
  d'une photo (`toMediaUrl`), à la place des adresses signées. Pas de `HEAD` dédié ni de
  `If-None-Match` (304) pour l'instant ; le 416 n'ajoute pas `Content-Range: bytes */taille`.

## Points ouverts

- **Qui appelle `create`** : la route d'envoi (`app/api/v1/(uploads)/upload/utils.ts`, voir
  [reception-des-fichiers.md](reception-des-fichiers.md)) appelle `create` après `putMany`, **pour les seuls
  fichiers que le stockage a écrits** (`success`, 20/10/2026). Un fichier dont la ligne ne peut pas être créée
  (pas de session, clé prise, base en panne) est **retiré du stockage et rendu en `fail`** : jamais d'objet sans
  ligne, jamais de succès sans id. La réponse porte l'`id` du média, que la création d'un bien utilise.
  Côté suppression, `deletePictures` n'appelle que `deleteManyByKeys` (la ligne) : le retrait du fichier S3 y
  est commenté, `deleteManyWithFilesByKeys` fait les deux.
- **Médias sans bien** : au clic sur « Publier le bien » les photos partent avant la création ; si le bien n'est
  jamais créé (page quittée, création refusée sans nouvel essai, photos retirées entre deux essais), ses médias
  et leurs fichiers restent. Le formulaire évite d'en ajouter à chaque essai (il ne renvoie pas ce qui est déjà
  parti), mais il faudra une purge des médias sans photo de bien après un délai (à décider avec la purge des
  photos retirées : `photos-des-biens.md`).
- **Visibilité** : un média est-il public ou signé ? Aujourd'hui rien ne le dit (pas de colonne) ;
  la visibilité suit l'entité qui le référence.
- **Dimensions** (largeur / hauteur pour les images) et **recadrage 3:4** : absents du modèle.
- Un média orphelin (plus aucune entité ne le référence) n'est pas détecté.

## Documents d'un client (10/11/2026)

Les fichiers d'un client (images et PDF, 5 Mo) sont des médias comme les autres, sous la clé `documents/clients/{uuid}.{ext}` (un UUID tiré par le
serveur, pas l'heure : `GET /api/v1/media` sert tout média à qui a une session). La table `client_documents` les rattache à un client avec un
titre et une description : cf. `documents-des-clients.md`. L'écriture sur S3 et la ligne `medias` sont faites par le service de la feature
`client-documents`, pas par la route `POST /api/v1/upload/pictures` (images seulement).
