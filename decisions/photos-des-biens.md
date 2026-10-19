# Photos des biens (`property-photos`)

Table, feature et routes en place (testées sur une base de test) ; pas encore branchées au formulaire · 19/10/2026 · `database/drizzle/schemas/property-photos.ts`, `features/property-photos/`, `app/api/v1/(property-photos)/`

## Décision

- **Une feature à part**, `property-photos/`, avec la logique métier des photos d'un bien : ajout, retrait, ordre, couverture, restauration, purge. Elle est séparée de `properties/` à la demande. Pas de ressource RBAC propre : les photos se gèrent avec **les droits du bien** (`property:read` pour les lire, `property:update` pour les changer, `property:delete` pour la purge).
- **Table de liaison `property_photos`** vers `medias` (modèle complet dans [table-properties.md](table-properties.md)) : `position` ordonne les photos actives (1 = en premier), la suppression est **douce**.
- **L'id d'une photo est l'id de son média.** Un média ne figure qu'une fois parmi les photos actives d'un bien ; la couverture du bien (`properties.cover_media_id`) est l'un de ces ids. La photo rendue est `{ id, name, position, isCover, url? }` (`name` : le nom d'origine du fichier ; `url` : absente tant que `storage` n'existe pas).
- **La couverture** est une colonne de `properties` (`coverMediaId`), **choisie à part**, pas forcément la première photo. Cette feature est **la seule à l'écrire** (son repository met à jour `properties.cover_media_id` en même temps que les photos, dans une transaction) ; `properties` la lit.
- **Sens des dépendances** : `properties` appelle `property-photos` (création avec photos, lecture), jamais l'inverse. Pour savoir si un bien existe, s'il est en ligne et quelle est sa couverture, le repository de lecture des photos lit la table `properties` directement (le bien et ses photos forment un seul ensemble).

## Règles

- **Ajouter** (`attach`) : les médias sont ajoutés à la suite. Un média inconnu ou supprimé (400), un média déjà parmi les photos (409), plus de 30 photos (400) sont refusés ; une couverture demandée doit être l'une des photos du bien, déjà là ou ajoutée (400). Sans couverture demandée, le bien garde la sienne, ou prend la **première photo ajoutée** s'il n'en a pas. Un média répété dans la demande ne compte qu'une fois (le premier rang gagne).
- **Retirer** (`remove`) : suppression **douce** ; les photos suivantes remontent d'un rang (les rangs restent 1..n). Si c'était la couverture, la photo **qui la suit par rang** la devient (la précédente si c'était la dernière) ; sans autre photo, le bien n'a plus de couverture. **On ne retire pas la dernière photo d'un bien en ligne** (409) : un bien en ligne a toujours une photo.
- **Réordonner** (`reorder`) : l'ordre reprend **toutes** les photos du bien, chacune une fois (400 sinon).
- **Couverture** (`setCover`) : parmi les photos du bien (404 sinon).
- **Restaurer** (`restore`) : une photo retirée depuis **moins de 30 jours** revient, **en dernière position** ; un bien sans couverture reprend la photo restaurée. 404 si elle n'a jamais été retirée, si les 30 jours sont écoulés ou si son média a disparu ; 409 si ce média est revenu entre-temps parmi les photos ; 400 au-delà de 30 photos.
- **Purger** (`purgeExpired`) : supprime **pour de bon** les lignes retirées depuis plus de 30 jours et **renvoie les ids de leurs médias** ; la feature `storage` (à venir) supprimera les fichiers S3 et les lignes `medias`. Le fichier d'une photo retirée reste donc dans S3 pendant les 30 jours.
- **Lire** : `list(propertyId)` (404 si le bien n'existe pas) et `listMany(ids)` (une seule requête pour une page de biens ; un bien sans photo n'y figure pas). Une photo dont le média est supprimé n'est plus active.
- **À la création d'un bien**, `properties` appelle `attach` : il faut donc `property:create` et `property:update`.

## Routes

Sous `app/api/v1/(property-photos)/property/[id]/…` (l'id d'une photo est celui de son média ; ajouter et réordonner sont des actions de la collection) :

| Route | Rôle | Réponse |
|---|---|---|
| `GET …/photos` | les photos actives, dans l'ordre | `200` + liste |
| `POST …/photos/add` `{ mediaIds, coverMediaId? }` | ajouter des photos | `201` + liste |
| `POST …/photos/order` `{ ids }` | poser l'ordre | `200` + liste |
| `POST …/photo/[mediaId]/cover` | choisir la couverture | `200` + liste |
| `DELETE …/photo/[mediaId]` | retirer la photo | `204` |

La restauration et la purge n'ont **pas de route** : une « corbeille » et un planificateur ne sont pas décidés.

## Où dans le code

- `features/property-photos/` : `dto/` (`PropertyPhotoSchema`, `PropertyPhotoInputSchema`, `attachPropertyPhotosSchema`, `reorderPropertyPhotosSchema`, `PROPERTY_PHOTOS_MAX`, `PROPERTY_PHOTO_RETENTION_DAYS`), `entities/`, `repositories/` (lecture avec jointure sur `medias` et `properties` ; écriture en transactions), `services.ts` (`PropertyPhotosServicesImpl`), `tests/`.
- Routes et leurs tests : `app/api/v1/(property-photos)/`.
- Vérifié sur une base de test (migration appliquée, vrais repositories et services) : ajout, couverture, ordre, retrait avec reprise de la couverture, dernière photo d'un bien en ligne, restauration à 29 jours puis refus à 31, purge, création qui échoue (bien supprimé en douce).

## Points ouverts

- **Plafond de 30 photos** : technique (borne les requêtes), pas une règle de la maquette ; à confirmer.
- **Purge** : aucun planificateur dans le projet ; la méthode attend d'être appelée (route protégée + cron, script, `pg_cron`). Son périmètre (photos seules, ou toute ligne supprimée en douce) et son usage (« corbeille » avec restauration, ou simple délai de sécurité) restent à décider.
- **`storage`** : les photos n'ont pas d'`url` tant que la feature n'existe pas (URL signées) ; elle créera aussi les lignes `medias` à l'envoi, que les photos supposent déjà présentes.
- **Médias orphelins** : un média envoyé puis jamais attaché à un bien n'est pas détecté (déjà noté dans [medias.md](medias.md)).
- **Maquette de l'étape 4** : à mettre à jour pour la couverture choisie à part (action « Définir comme couverture » sur chaque photo, la première envoyée l'étant par défaut) ; le formulaire ne la porte pas encore.
- **Droits à la création** : créer avec des photos demande `property:create` et `property:update`. Si ce n'est pas voulu, il faudra une méthode d'ajout propre à la création (ou le droit de modifier inclus dans celui de créer).
