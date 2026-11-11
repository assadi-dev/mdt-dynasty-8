# Réception des fichiers (`uploads`)

**Statut** : la route `POST /api/v1/upload/pictures` envoie les photos **directement sur S3** (un ou plusieurs fichiers, `putMany`) ; le circuit par le disque décrit plus bas (`features/uploads`) n'est plus appelé par la route
**Date** : 2026-10-19 · mis à jour le 2026-10-20
**Code** : `app/api/v1/(uploads)/upload/pictures/route.ts` et `upload/utils.ts` (route actuelle), `features/uploads/` (circuit disque, plus appelé)

## Route actuelle : plusieurs photos d'un coup sur S3 (2026-10-20)

`POST /api/v1/upload/pictures?prefix=photos/decorators`, `multipart/form-data` avec **un ou plusieurs fichiers**, quel que soit le nom de leur champ (`file`, `files[]`…) : les champs texte d'Uppy (`name`, `type`) sont ignorés (`readFormFiles`, `app/api/api-handlers.ts`).

- **Réponse** `201 { success: [{ id, key, originalName, size, contentType, extension }], fail: [{ id, reason, originalName }] }` (`UploadPicturesResultSchema`, `features/uploads/dto/schema.ts`). `id` est l'**id du média** créé pour le fichier (celui qu'une photo de bien attend) ; sans ligne `medias`, un fichier n'est jamais en `success` : il est **retiré du stockage** et rendu en `fail` (« Impossible d'enregistrer le fichier. »), pour que le navigateur n'ait jamais une clé sans id et qu'aucun objet ne reste sans ligne. `key` est la clé du fichier sur S3 (`photos/1792453108407.jpg`) ; `fail` liste les fichiers que le stockage a refusés (les autres sont écrits), avec leur nom d'origine puisque le navigateur ne connaît pas la clé qu'on leur avait donnée. Un client Uppy en une requête par fichier lit `body.success[0]`.
- **Un seul appel à `StorageServicesImpl.putMany`** pour tous les fichiers (5 envois à la fois, cf. [stockage-s3.md](stockage-s3.md)). Les clés partent de la milliseconde de réception et prennent chacune la suivante : deux fichiers d'une même requête ne portent jamais la même clé (`putMany` refuserait la demande).
- **Gardes dans `upload/utils.ts`** (`generateS3Key`), car la route n'appelle plus `UploadsServicesImpl` qui les faisait : le dossier doit être une valeur de `S3_STORAGE_PREFIXES` (manquant ou inconnu : 400) et le **format** du type MIME annoncé doit être dans `UPLOAD_MIME_TYPES` (JPG, PNG, WebP, AVIF ; sinon 400). Un fichier hors liste **refuse toute la demande**, rien n'est envoyé. L'extension vient du type, jamais du nom.
- **Lignes `medias`** (20/10/2026) : après `putMany`, la route crée une ligne par fichier **écrit** (`success`),
  jamais pour un fichier refusé (`fail`) — `MediasServicesImpl.create`, cf. [medias.md](medias.md).
- **`DELETE`** (même route) : `{ keys: [...] }` → `deletePictures` → `MediasServicesImpl.deleteManyByKeys` (les lignes
  seulement ; le retrait du fichier S3 par `StorageServicesImpl.removeMany` y est commenté).

**Pas fait dans cette route** : la route elle-même ne vérifie aucune session, mais `MediasServicesImpl.create` en exige une : sans session, aucun fichier n'est gardé (tous en `fail`, objets retirés) ; le plafond de 5 Mo (`UPLOAD_MAX_SIZE`) n'est pas appliqué (celui de `putMany`, 25 Mo par fichier, l'est), et deux requêtes parallèles dans la même milliseconde avec le même format pourraient obtenir la **même clé** (la seconde écraserait la première en silence ; Uppy envoie 5 fichiers en parallèle par défaut en mode non groupé). Non reproduit le 20/10/2026 (4 tours de 5 envois simultanés, 20 clés distinctes), mais rien ne l'exclut : une clé `photos/{uuid}.{ext}` tirée par le serveur supprimerait le risque.

---

## Premier circuit : par le disque (2026-10-19, plus appelé par la route)

## Décision

Uppy a besoin d'une adresse où envoyer les fichiers. `POST /api/v1/upload` reçoit un fichier
(`multipart/form-data`, champ `file`) et l'écrit **sur le disque du serveur**, dans un dossier d'attente
(`chunk/` à la racine du projet), puis rend sa **clé de stockage**. Rien ne part encore sur S3 ni dans la
table `medias`.

- **Le dossier de destination se donne dans l'adresse** : `POST /api/v1/upload/pictures?prefix=photos/decorators`. `prefix` est
  **obligatoire** et vient d'une liste fermée, `S3_STORAGE_PREFIXES` (`core/storage.ts` : `pictures` →
  `photos`, `decoratorPictures` → `photos/decorators`, `propertyPictures` → `photos/properties`, `employeesPictures` →
  `photos/employees`, `videos` →
  `videos`, `documents` → `documents`). Le client envoie la valeur
  (`S3_STORAGE_PREFIXES.decoratorPictures`), jamais un texte libre : manquant ou inconnu (`photo`, `../etc`,
  `photos/..`), c'est un 400. Seule l'adresse le porte : un champ `prefix` du formulaire est ignoré.
- **Clé de stockage** : `{prefix}/{timestamp}.{extension}`, par exemple `photos/decorators/1760875200000.jpg`, `photos/properties/1760875200000.jpg` ou `photos/employees/1760875200000.jpg` (31/10/2026 : un dossier par propriétaire de la photo, sans barre oblique initiale, que `medias.key` refuse). Les médias déjà enregistrés gardent leur clé `photos/{timestamp}.{ext}` : la clé est lue en base, rien n'est déplacé. C'est la
  clé que le fichier aura sur S3 (`StorageServices.put`) et dans `medias.key` : le serveur n'a plus qu'à
  l'envoyer. Le timestamp est la milliseconde de réception (`Date.now()`).
- **Chemin sur le disque** : `chunk/{timestamp}/{timestamp}.{extension}` (`savedPath`, relatif au dossier
  d'attente), **sans le dossier de destination**. Le timestamp de la clé est le même : il permet de
  retrouver le fichier à partir de la clé. `savedPath` reste au serveur, la route ne le rend pas.
- **Réponse** : `201` et `{ key, originalName, size, mimetype, extension }` — de quoi remplir plus tard la
  ligne `medias` (le nom d'origine n'existe nulle part ailleurs : le disque ne le garde pas).
- **Qui peut envoyer** : un utilisateur connecté (`requireUser`, 401 sinon). Pas de permission précise : le
  droit de rattacher un fichier à un bien ou à un employé se vérifie à ce moment-là (`property:update`…).

## Règles

- **L'extension vient du type MIME, pas du nom** : `image/jpeg` → `jpg`, `image/png` → `png`, `image/webp` → `webp`,
  `image/avif` → `avif` (`UPLOAD_MIME_TYPES`). Un fichier « evil.php » envoyé en `image/jpeg` s'écrit en `.jpg`. Un autre
  format (PDF) s'ajoute dans cette table. Le message de refus dit les quatre formats : « Format non accepté : JPG, PNG,
  WebP ou AVIF. »
- **Taille** : 5 Mo au plus (`UPLOAD_MAX_SIZE`), fichier vide refusé. C'est un plafond serveur ; les écrans
  posent le leur, plus bas (800 Ko pour une photo de bien, côté Uppy).
- **Deux envois dans la même milliseconde ne se marchent pas dessus** : le dossier `{timestamp}` se réserve
  par un `mkdir` atomique ; s'il existe, le repository prend la milliseconde suivante (la clé rendue porte
  le timestamp retenu, qui peut donc avoir quelques millisecondes d'écart avec l'heure de réception). Uppy
  envoie cinq fichiers en parallèle par défaut : le cas arrive.
- **Un envoi qui échoue ne laisse pas de dossier vide** derrière lui.
- **Le nom d'origine** est rendu sans dossier (`C:\fakepath\a.jpg` → `a.jpg`), sans espace au bord, borné à
  255 caractères. Il n'entre jamais dans un chemin du disque.
- **Une panne du disque** (permissions, disque plein) remonte en 500 générique : le chemin n'est pas rendu
  au client, il est journalisé côté serveur.

## Réglages

- **Dossier d'attente** : `UPLOAD_CHUNK_DIR` (`core/env.ts`), facultatif, `chunk` par défaut — relatif à la
  racine du projet (`path.join(process.cwd(), …)` : un chemin absolu ne marche pas, il serait collé à la
  racine). `chunk/` est dans `.gitignore`.
- **Côté Uppy** (à brancher, non fait) : le plugin `@uppy/xhr-upload` (installé le 2026-10-19, pas encore
  utilisé) avec `endpoint: \`/api/v1/upload?prefix=${S3_STORAGE_PREFIXES.pictures}\``. Ses réglages par
  défaut conviennent : `POST`, `formData: true`, champ `file`, toutes les méta-données envoyées en champs
  (le service les ignore).

## Où dans le code

| Fichier | Rôle |
|---|---|
| `features/uploads/dto/schema.ts` | `UPLOAD_MIME_TYPES`, `UPLOAD_MAX_SIZE`, `receiveUploadSchema`, `UploadedFile` |
| `features/uploads/services.ts` | `UploadsServicesImpl.receive` : session, validation, extension, octets, appel du repository |
| `features/uploads/repositories/write.ts` | écriture sur le disque, réservation du dossier, nettoyage |
| `app/api/v1/(uploads)/upload/route.ts` | `POST`, lit le formulaire avec `readFormData` (`app/api/api-handlers.ts`) |
| `core/env.ts` | `UPLOAD_CHUNK_DIR` |

## Points ouverts

- **La suite** : une méthode qui reprend la clé, lit le fichier du disque, l'envoie par
  `StorageServices.put` sous cette clé (cf. [stockage-s3.md](stockage-s3.md)), crée la ligne `medias` (cf.
  [medias.md](medias.md)) et retire le fichier du disque. Aujourd'hui rien ne lit ni ne supprime les
  fichiers du dossier d'attente : ils s'accumulent.
- **Fichiers abandonnés** : un envoi jamais rattaché à un bien reste sur le disque ; un nettoyage par âge
  (le timestamp est dans le nom du dossier) sera utile.
- **Contenu non vérifié** : le type MIME est celui que déclare le navigateur. On ne lit pas les premiers
  octets (signature JPEG / PNG) ; à ajouter avant de servir ces fichiers tels quels.
- **Taille du corps** : le serveur lit tout le corps de la requête avant de la refuser s'il est trop
  gros. Une limite en amont (reverse proxy, `Content-Length`) reste à poser.
- **Pas de reprise ni de morceaux** : un fichier = une requête (le dossier s'appelle `chunk`, mais il ne
  reçoit pas de morceaux). Un envoi résumable demanderait un autre protocole.
- **Dossier et format ne sont pas liés** : `videos` et `documents` sont acceptés comme dossier, mais la
  liste des formats (`UPLOAD_MIME_TYPES`) ne contient que des images (JPG, PNG, WebP, AVIF) ; un PDF ou une vidéo sont refusés
  tant qu'on ne les y ajoute pas. Lier chaque dossier à ses formats (les photos n'acceptent que des images)
  reste à faire.
- **Nom du paramètre** : `prefix` (et non `path`, nom du premier essai dans la route) : il porte une valeur
  de `S3_STORAGE_PREFIXES`.
- **Photos de bien** : l'étape 4 du formulaire garde ses photos locales (`blob:`) ; la brancher sur cette
  route est la suite (cf. [photos-formulaire.md](photos-formulaire.md)).
