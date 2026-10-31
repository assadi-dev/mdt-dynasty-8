# Photos des biens (`property-photos`)

Table, feature et routes en place (testées sur une base de test) ; branchées au formulaire d'ajout par l'envoi des photos au clic sur « Publier le bien » (le formulaire appelle l'API réelle ; les mocks ne servent qu'aux tests) · 19/10/2026, mis à jour le 20/10/2026 · `database/drizzle/schemas/property-photos.ts`, `features/property-photos/`, `app/api/v1/(property-photos)/`

## Décision

- **Une feature à part**, `property-photos/`, avec la logique métier des photos d'un bien : ajout, retrait, ordre, couverture, restauration. Elle est séparée de `properties/` à la demande. Pas de ressource RBAC propre : les photos se gèrent avec **les droits du bien** (`property:read` pour les lire, `property:update` pour les changer).
- **Table de liaison `property_photos`** vers `medias` (modèle complet dans [table-properties.md](table-properties.md)) : `position` ordonne les photos actives (1 = en premier), la suppression est **douce**.
- **L'id d'une photo est l'id de son média.** Un média ne figure qu'une fois parmi les photos actives d'un bien ; la **première (position 1) est la couverture du bien**. La photo rendue est `{ id, name, position, url? }` (`name` : le nom d'origine du fichier ; `url` : absente tant que `storage` n'existe pas).
- **La couverture est la photo en position 1** (décidé le 19/10/2026 pour moins de complexité) : pas de colonne, pas de drapeau, `properties` n'a rien à garder cohérent. Retirer ou réordonner les photos suffit à la changer ; le front la lit avec `photos[0]`. Elle ne peut donc pas différer de la première photo de la galerie.
- **Sens des dépendances** : `properties` appelle `property-photos` (création avec photos, lecture), jamais l'inverse. Pour savoir si un bien existe et s'il est en ligne, le repository de lecture des photos lit la table `properties` directement (le bien et ses photos forment un seul ensemble).

## Règles

- **Ajouter** (`attach`) : les médias sont ajoutés à la suite. Un média inconnu ou supprimé (400), un média déjà parmi les photos (409), plus de 30 photos (400) sont refusés ; sur un bien sans photo, la **première ajoutée** prend le rang 1 et devient la couverture. Un média répété dans la demande ne compte qu'une fois (le premier rang gagne).
- **Retirer** (`remove`) : suppression **douce** ; les photos suivantes remontent d'un rang (les rangs restent 1..n). Retirer la première photo donne donc la couverture à la deuxième ; sans autre photo, le bien n'a plus de couverture. **On ne retire pas la dernière photo d'un bien en ligne** (409) : un bien en ligne a toujours une photo.
- **Réordonner** (`reorder`) : l'ordre reprend **toutes** les photos du bien, chacune une fois (400 sinon).
- **Couverture** (`setCover`) : la photo choisie (parmi celles du bien, 404 sinon) passe **en première position**, les autres gardent leur ordre.
- **Poser la liste** (`replace`, `property:update`, 20/10/2026) : le service de `properties` l'appelle quand `PATCH` reçoit `photos`. La liste est **entière** : au moins une photo, 30 au plus, un média répété ne compte qu'une fois (le premier rang gagne). Ce qui n'y figure plus est retiré (suppression douce, restaurable 30 jours), les nouveaux médias sont ajoutés (400 si l'un n'existe pas), les autres changent de rang, **dans une seule transaction**. Rejouer la même liste ne change rien. La modification du bien pose les photos **avant** le reste (c'est ce qui peut refuser) : un échec laisse le bien intact.
- **Adresse = la route des médias** (28/10/2026, remplace l'adresse signée du 20/10) : chaque photo, partout où le service la rend (`list`, donc `GET /property/[id]` et les réponses d'ajout, de réordonnancement… ; `listMany`, donc **chaque bien d'une page de la liste** ; `coverUrls`, la couverture de la liste de choix), a pour `url` `/api/v1/media?key=<clé du fichier>` (`toMediaUrl`, `lib/media-url.ts`). Stable (elle n'expire pas), relative, **sans aucun appel au stockage** : c'est une chaîne. Avant, `listMany` ne rendait pas d'`url` (signer chaque photo d'une page coûtait un calcul par photo), donc les vignettes du tableau et des cartes retombaient toujours sur l'image de secours. `PROPERTY_PHOTO_URL_EXPIRES` est supprimé. La route est **publique pour les photos d'un bien en ligne** : sans compte, elle ne sert que les photos actives d'un bien en ligne (`PropertyPhotosServicesImpl.isPublic`), tout autre fichier exige une session (cf. `medias.md`). Le catalogue public utilise donc la même adresse que le back-office. Une photo d'un bien hors ligne redevient privée.
- **Restaurer** (`restore`) : une photo retirée depuis **moins de 30 jours** revient, **en dernière position** ; sur un bien sans photo, elle prend le rang 1 (la couverture). Une photo retirée qui était la couverture ne la redevient pas en revenant. 404 si elle n'a jamais été retirée, si les 30 jours sont écoulés ou si son média a disparu ; 409 si ce média est revenu entre-temps parmi les photos ; 400 au-delà de 30 photos.
- **Pas de purge pour l'instant** (retirée le 19/10/2026, à reprendre avec `storage` et S3) : une photo retirée reste en base, et son fichier dans S3, sans suppression définitive. Seule la restauration respecte les 30 jours (au-delà, la photo reste retirée et ne revient plus).
- **Lire** : `list(propertyId)` (404 si le bien n'existe pas) et `listMany(ids)` (une seule requête pour une page de biens ; un bien sans photo n'y figure pas). Une photo dont le média est supprimé n'est plus active.
- **À la création d'un bien**, `properties` appelle `attach` : il faut donc `property:create` et `property:update`.

## Routes

Sous `app/api/v1/(property-photos)/property/[id]/…` (l'id d'une photo est celui de son média ; ajouter et réordonner sont des actions de la collection) :

| Route | Rôle | Réponse |
|---|---|---|
| `GET …/photos` | les photos actives, dans l'ordre | `200` + liste |
| `POST …/photos/add` `{ mediaIds }` | ajouter des médias à la suite (ids de médias) | `201` + liste |
| `POST …/photos/order` `{ ids }` | poser l'ordre | `200` + liste |
| `POST …/photo/[mediaId]/cover` | choisir la couverture : la photo passe en première position | `200` + liste |
| `DELETE …/photo/[mediaId]` | retirer la photo | `204` |

Les mêmes changements se font aussi **d'un seul coup avec la modification du bien** (20/10/2026) : `PATCH /api/v1/property/[id]` accepte `photos: [{ id }]`, la liste **entière** voulue dans l'ordre (ids de médias ; la première est la couverture). C'est ce que l'éditeur envoie à « Enregistrer ». Absent, les photos ne bougent pas.

La restauration n'a **pas de route** : une « corbeille » n'est pas décidée.

## Où dans le code

- `features/property-photos/` : `dto/` (`PropertyPhotoSchema`, `PropertyPhotoInputSchema`, `attachPropertyPhotosSchema`, `reorderPropertyPhotosSchema`, `PROPERTY_PHOTOS_MAX`, `PROPERTY_PHOTO_RETENTION_DAYS`), `entities/`, `repositories/` (lecture avec jointure sur `medias` et `properties` ; écriture en transactions), `services.ts` (`PropertyPhotosServicesImpl`), `tests/`.
- Routes et leurs tests : `app/api/v1/(property-photos)/`.
- Vérifié sur une base de test (migration appliquée, vrais repositories et services) : ajout, ordre, couverture par passage en tête, retrait qui remonte les rangs (sans toucher un autre bien), dernière photo d'un bien en ligne, restauration à 29 jours puis refus à 31, création qui échoue (bien supprimé en douce).

## Points ouverts

- **Plafond de 30 photos** : technique (borne les requêtes), pas une règle de la maquette ; à confirmer.
- **Purge à reprendre avec `storage`** (le service existe : `StorageServicesImpl.remove(key)` retire un fichier du bucket, idempotent ; `removeMany(keys)` en retire plusieurs et dit lesquels sont partis, voir [stockage-s3.md](stockage-s3.md)) : supprimer pour de bon les photos retirées depuis plus de 30 jours, puis leurs fichiers S3 et leurs lignes `medias`. À décider alors :
  - le mécanisme : le projet n'a aucun planificateur (route protégée appelée par un cron, script, `pg_cron`) ;
  - le périmètre : les photos seules, ou toute ligne supprimée en douce ;
  - l'usage : une « corbeille » où l'on restaure, ou un simple délai de sécurité avant le nettoyage S3 ;
  - **ne supprimer que les médias qui n'ont plus aucune ligne dans `property_photos`** (et aucune autre référence, comme `employees.photoId`) : rien n'empêche aujourd'hui le même média d'être attaché à deux biens, et supprimer son fichier casserait l'autre bien.
- **`storage`** : les photos n'ont pas d'`url` tant que la feature n'existe pas (URL signées) ; elle créera aussi les lignes `medias` à l'envoi, que les photos supposent déjà présentes.
- **Médias orphelins** : un média envoyé puis jamais attaché à un bien n'est pas détecté (déjà noté dans [medias.md](medias.md)).
- **Étape 4 du formulaire** : faite le 19/10/2026 (dépôt par Uppy, glisser par Swapy, la première photo est la couverture), voir [photos-formulaire.md](photos-formulaire.md). Ses photos sont locales jusqu'au clic sur « Publier le bien », qui les envoie puis crée le bien avec l'id de leur média (cf. [photos-formulaire.md](photos-formulaire.md)) ; la modification d'un bien enregistre leurs changements (photos ajoutées, retirées, réordonnées, couverture) en posant la liste entière : `replace`, ci-dessus.
- **Droits à la création** : créer avec des photos demande `property:create` et `property:update`. Si ce n'est pas voulu, il faudra une méthode d'ajout propre à la création (ou le droit de modifier inclus dans celui de créer).
