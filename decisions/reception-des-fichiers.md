# Réception des fichiers (`uploads`)

**Statut** : première étape en place — le fichier est posé sur le disque du serveur, pas encore sur S3
**Date** : 2026-10-19
**Code** : `features/uploads/`, `app/api/v1/(uploads)/upload/route.ts`

## Décision

Uppy a besoin d'une adresse où envoyer les fichiers. `POST /api/v1/upload` reçoit un fichier
(`multipart/form-data`, champ `file`) et l'écrit **sur le disque du serveur**, dans un dossier d'attente
(`chunk/` à la racine du projet), puis rend sa **clé**. Rien ne part encore sur S3 ni dans la table `medias`.

- **Clé et chemin** : `{timestamp}/{timestamp}.{extension}`, relatifs au dossier d'attente. Exemple :
  `chunk/1760875200000/1760875200000.jpg`, clé `1760875200000/1760875200000.jpg`. Le timestamp est la
  milliseconde de réception (`Date.now()`).
- **Réponse** : `201` et `{ key, originalName, size, mimetype, extension }` — de quoi remplir plus tard la
  ligne `medias` (le nom d'origine n'existe nulle part ailleurs : le disque ne le garde pas).
- **Qui peut envoyer** : un utilisateur connecté (`requireUser`, 401 sinon). Pas de permission précise : le
  droit de rattacher un fichier à un bien ou à un employé se vérifie à ce moment-là (`property:update`…).

## Règles

- **L'extension vient du type MIME, pas du nom** : `image/jpeg` → `jpg`, `image/png` → `png`
  (`UPLOAD_MIME_TYPES`). Un fichier « evil.php » envoyé en `image/jpeg` s'écrit en `.jpg`. Un autre format
  (WebP, PDF) s'ajoute dans cette table.
- **Taille** : 5 Mo au plus (`UPLOAD_MAX_SIZE`), fichier vide refusé. C'est un plafond serveur ; les écrans
  posent le leur, plus bas (500 Ko pour une photo de bien, côté Uppy).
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
  racine du projet, ou absolu (un volume). `chunk/` est dans `.gitignore`.
- **Côté Uppy** (à brancher, non fait) : le plugin `@uppy/xhr-upload` (installé le 2026-10-19, pas encore utilisé) avec
  `endpoint: "/api/v1/upload"`. Ses réglages par défaut conviennent : `POST`, `formData: true`, champ
  `file`, toutes les méta-données envoyées en champs (le service les ignore).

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
  `StorageServices.put` (cf. [stockage-s3.md](stockage-s3.md)), crée la ligne `medias` (cf.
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
- **Photos de bien** : l'étape 4 du formulaire garde ses photos locales (`blob:`) ; la brancher sur cette
  route est la suite (cf. [photos-formulaire.md](photos-formulaire.md)).
