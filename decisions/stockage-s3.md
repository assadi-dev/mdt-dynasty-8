# Stockage S3 (feature `storage`)

Service en place, testé sur MinIO ; aucune route propre (la lecture d'un fichier passe par `GET /api/v1/media`, feature `medias`) · 19/10/2026, `read` ajouté le 23/10/2026 · `lib/s3-storage.ts`, `features/storage/`

## Décision

- **Un service transverse**, `StorageServicesImpl` (`features/storage/services.ts`), que les autres features appellent (photos d'un bien, fiche d'un employé), jamais l'interface. Comme `audit`, **pas de ressource RBAC** et **aucune permission vérifiée** : c'est la feature appelante qui contrôle les droits de son utilisateur (`property:update`…) avant de lui demander une adresse ou d'écrire un fichier. **Aucune route ne l'expose** (la route `GET /api/v1/media?key=` est celle de `medias`, qui l'appelle).
- **Un client** (`S3_CLIENT`, `lib/s3-storage.ts`, variables `S3_*` validées par `core/env.ts`) et **un bucket** (`S3_BUCKET`) ; seuls les repositories de la feature touchent au SDK (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`).
- **Sept méthodes**, chacune une opération différente :

| Méthode | Rôle |
|---|---|
| `put({ key, body, contentType? })` | écrit un fichier venu du serveur ; rend `{ bucket, key, size, contentType, etag }`, de quoi remplir une ligne `medias` |
| `putMany(files)` | écrit **plusieurs** fichiers (un tableau d'objets comme ceux de `put`), fichier par fichier : rend `{ success, fail }` où `success` porte les **objets écrits** (taille, type, empreinte : de quoi remplir les lignes `medias`) et `fail` les refus (`id` = la clé, `reason`) ; 5 envois à la fois |
| `remove(key)` | retire un fichier du bucket ; **idempotent** (S3 répond pareil pour une clé absente) |
| `removeMany(keys)` | retire plusieurs fichiers, **fichier par fichier** : rend `{ success, fail }` (clés retirées ; clés refusées avec `id` = la clé et `reason`) ; par lots de 1000 ; **idempotent** lui aussi |
| `exists(key)` | l'objet existe-t-il ? Un `HeadObject` (le fichier n'est pas lu) : `true` / `false` ; **lève** (502/503) si le stockage ne peut pas répondre, jamais `false` par défaut |
| `existsMany(keys)` | même question pour plusieurs clés (5 requêtes à la fois, `STORAGE_EXISTS_MANY_CONCURRENCY`) : rend `{ found, missing }` dans l'ordre de la demande ; lève si une clé n'a pas pu être vérifiée |
| `presign({ key, operation, expiresIn?, contentType? })` | adresse signée : `upload` (PUT, le navigateur envoie sans passer par le serveur) ou `download` (GET, lecture sans bucket public) ; rend `{ key, method, url, headers, expiresAt }` |
| `clear({ bucket })` | **vide** le bucket, par lots de 1000, et rend le nombre d'objets supprimés |
| `delete({ bucket })` | **supprime le bucket** lui-même, qui doit être vide |

  Les noms suivent la convention des features : `clear` est le « vider » du service, `delete` la suppression du bucket, `remove` celle d'un fichier (à ne pas confondre avec `remove` des hooks de page, qui est un `delete`).

## Règles

- **Clé d'objet** (`medias.key`) : 1 à 1024 octets UTF-8, ni `/` au bord, ni segment vide, `.` ou `..`, ni `\`, ni caractère de contrôle, ni espace au bord. Elle est **refusée, pas corrigée** : la clé rendue est celle qu'on a demandée.
- **`put`** : texte ou octets (un `Buffer` est un `Uint8Array`), **25 Mo au plus** (le corps passe par la mémoire du serveur ; au-delà, `presign`). Type de contenu par défaut : `application/octet-stream`.
- **`presign`** : 15 minutes par défaut, 1 seconde à 7 jours (limite de la signature V4). Le **type de contenu ne se signe que pour un envoi** ; signé, le stockage refuse (403) tout autre `Content-Type` : le client doit renvoyer celui des `headers` rendus.
- **`putMany`** : S3 n'a pas d'écriture groupée, chaque fichier est une requête ; le service en lance **5 à la fois** (`STORAGE_PUT_MANY_CONCURRENCY`, autant qu'Uppy en envoie en parallèle) et lance le suivant dès qu'un envoi se termine. **Une entrée invalide refuse toute la demande, avant d'écrire quoi que ce soit** (ValidationError) : aucun fichier, un fichier invalide (clé, corps de plus de 25 Mo, type), ou **deux fichiers de même clé** (on ne devine pas lequel garder, à la différence de `removeMany` qui dédoublonne). Sinon il ne lève pas : un fichier que S3 refuse est en `fail` avec un motif sans détail du SDK, un stockage injoignable met tout en `fail` (« Le stockage est injoignable. »). Les deux listes gardent l'ordre de la demande, quel que soit l'ordre dans lequel les envois finissent. Le plafond de 25 Mo vaut par fichier ; le nombre de fichiers n'est pas plafonné (les corps sont déjà en mémoire chez l'appelant).
- **`removeMany`** : un tableau de clés (`string[]`), au moins une, chacune valide ; une clé répétée ne compte qu'une fois. **Une clé invalide refuse toute la demande** (ValidationError, rien n'est supprimé). Sinon il ne lève pas : S3 refuse un fichier → il est en `fail` avec le motif générique « Impossible de retirer le fichier. » (jamais le message du SDK) ; une requête de lot qui échoue (refus de S3, stockage injoignable) met les clés du lot en `fail` (« … injoignable ») et **les lots suivants partent quand même**. Une clé que S3 ne donne ni supprimée ni refusée est un échec. Les deux listes gardent l'ordre de la demande ; pas de plafond, une demande de 2 500 clés fait trois requêtes. Même forme de résultat que les autres actions multiples du projet (`convention-api.md` §4.1), mais le service n'a pas de route.
- **`clear` et `delete`** : le nom du bucket est **exigé, jamais deviné**, et ce ne peut être que celui de l'application (BadRequest sinon) ; ce sont des opérations de script d'administration ou de test, **pas d'une action de l'interface**. `clear` relit la première page de la liste après chaque lot et s'arrête sur un objet refusé (il reviendrait à chaque lecture) ; il ne supprime pas les versions d'un bucket versionné. `delete` rend Conflict (409) si le bucket n'est pas vide, NotFound (404) s'il n'existe pas, et **rien ne le recrée**.
- **Erreurs** : une entrée invalide est une ValidationError (400) ; un refus de S3 une **BadGateway (502)**, un stockage éteint, injoignable ou trop lent une **ServiceUnavailable (503)**, **sans détail du SDK** (ni message, ni adresse interne).

## Deux pièges que MinIO a révélés

Vérifiés sur le MinIO du projet, avec un bucket jetable (voir plus bas), pas seulement par les tests :

- **Sommes de contrôle.** Depuis 2025 le SDK ajoute un CRC32 à toute requête, URL pré-signées comprises : l'URL d'envoi portait `x-amz-checksum-crc32` (celle d'un corps vide) et un navigateur, qui envoie un autre corps, ne peut pas la satisfaire (S3 et R2 refusent l'envoi ; MinIO, plus tolérant, l'accepte). `S3_CLIENT` est donc réglé sur `requestChecksumCalculation` / `responseChecksumValidation: "WHEN_REQUIRED"` (`DeleteObjects`, qui l'exige, garde la sienne).
- **`Content-Type` non signé.** Le SDK ne signe pas cet en-tête par défaut (`SignedHeaders=host`) : l'URL d'envoi acceptait n'importe quel type. Le repository passe `signableHeaders: new Set(["content-type"])` quand un type est annoncé (`SignedHeaders=content-type;host`).

Les tests `tests/presign.test.ts` signent pour de vrai (sans réseau) et vérifient les deux points ; ils échouent sans les corrections.

## Où dans le code

- `lib/s3-storage.ts` (le client), `features/storage/` : `dto/` (schémas, validateur), `entities/` (contrats `StorageServices`, `IStorageReadRepository`, `IStorageWriteRepository`), `repositories/` (`read` : `getObject`, `presignGet`, `listKeys` ; `write` : `put`, `delete`, `deleteMany`, `deleteBucket`, `presignPut`), `services.ts`, `tests/`.
- `exists` et `existsMany` vérifiés sur le MinIO du projet (objet écrit -> `true`, clé absente -> `false` sans erreur, doublon ignoré, après `remove` -> `false`), sous un préfixe jetable.
- `putMany` et `removeMany` vérifiés sur le MinIO du projet (23 fichiers écrits en 69 ms, ordre respecté, relecture par URL signée, doublon refusé sans rien écrire, 23 fichiers + une clé absente retirés, relecture en 404), sous un préfixe jetable.
- Vérifié sur le MinIO du projet (`docker compose up -d minio`, bucket jetable créé puis supprimé) : écriture, relecture par URL signée, envoi par URL signée (PUT 200, autre `Content-Type` en 403), URL expirée (403), `remove` idempotent, `clear` de 1 103 objets en deux lots, `delete` (Conflict, puis réussi, puis NotFound), `put` dans un bucket absent (BadGateway sans détail).

- `read` (23/10/2026) : lit un objet **en flux** (`GetObject`), en entier ou par plage (`bytes=a-b`, `a-`, `-n`) pour lire une vidéo par morceaux sans la charger. Clé absente -> `NotFound`, plage hors du fichier (`InvalidRange`) -> `RangeNotSatisfiable` (416), autre refus -> `BadGateway` / `ServiceUnavailable` sans détail du SDK. Vérifié sur le MinIO du projet : 3 Mio lus en entier et par morceaux (milieu, fin, suffixe, plage tronquée, hors du fichier), clé absente, annulation du flux. Voir [medias.md](medias.md).

## Points ouverts

- **Le bucket doit exister** : rien ne le crée (ni le conteneur MinIO, ni le service, qui n'a pas de `createBucket`). Après un `docker compose up`, il faut le créer (console MinIO, `mc mb`) ; un `put` dans un bucket absent répond 502. Un `ensureBucket` au démarrage ou dans le seed est à décider.
- **`S3_ENDPOINT` et le port de MinIO** : `S3_ENDPOINT` doit pointer le port publié par Docker (`DOCKER_S3_STORAGE_PORT`), pas celui du conteneur (9000) : dans un `.env` où ce port est 9233, un endpoint en `:9000` ne joint rien.
- **La ligne `medias`** : ce service écrit et signe, il ne crée aucune ligne. Qui la crée et quand (à la demande de signature, ou à la confirmation de l'envoi) est dans [medias.md](medias.md).
- **Envoi du navigateur** : pour l'instant les fichiers passent par le serveur (`POST /api/v1/upload`, disque d'attente, cf. [reception-des-fichiers.md](reception-des-fichiers.md)), sans S3. Ensuite, soit le serveur les relaie par `put`, soit on branche `@uppy/aws-s3` sur `presign` (`getUploadParameters` → `{ method, url, headers }`) ; MinIO a `MINIO_API_CORS_ALLOW_ORIGIN: "*"`, un bucket S3 réel demandera sa règle CORS (PUT, en-tête `Content-Type`).
- **Purge** : `removeMany(keys)` existe pour la purge des photos retirées depuis plus de 30 jours (cf. [photos-des-biens.md](photos-des-biens.md)) ; reste à écrire la purge elle-même, qui ne supprimera les lignes `medias` que des clés en `success`.
- **Lecture publique** : `download` signe pour tous ; servir un bien publié sans signer (bucket ou préfixe public, ou CDN) reste à décider avec le catalogue.
