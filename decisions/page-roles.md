# Page « Rôles & permissions »

**Statut** : en place (24/10/2026) — liste, éditeur, création, duplication, suppression d'un rôle sans membre, onglet Membres ; **règles de gestion revues le 24/11/2026** (ci-dessous)
**Code** : `app/(private)/admin/roles/` · `features/roles/` · `app/api/v1/(roles)/` · `constants/role.ts`, `constants/permissions.ts`
**Design** : `maquette/pencil-new.pen`, frames `tKGJU`, `HJ6gZ`, `W77BxV`, `Y4iBl`, `zPHTN`, `YylCe` (cf. [maquette/decisions/bo-rbac.md](../maquette/decisions/bo-rbac.md)) ; règles : [rbac.md](rbac.md)

## Décision

- **Deux colonnes** : le panneau des rôles par rang à gauche, l'éditeur du rôle choisi à droite. Le rôle
  affiché est dans l'URL (`?role=<id>`), le premier de la liste par défaut.
- **Liste en cascade** (pages, puis actions) + **récapitulatif toujours visible**, comme décidé le
  06/10/2026. Recherche d'une page à l'autre (« supprimer » donne tous les `*:delete`), « Tout cocher (n) ».
  Sur une page, **« Contrôle total »** (clé `link:*`, case à gauche, sans icône) ouvre la liste et **remplace
  « Tout cocher »** ; les cases sont à gauche, sans icône sur les actions (cf. [rbac.md](rbac.md), « Contrôle total »).
  Cocher une action coche « Voir » (`:read`), qui devient « Requis » tant qu'une autre action de la page reste cochée.
- **Les modifications attendent « Enregistrer le rôle »** (barre en bas, seul bouton or plein de la page) :
  nom et actions partent ensemble en un `PATCH`, avec la liste **complète** des actions. Un **brouillon par
  rôle** survit quand on parcourt la liste ; `beforeunload` prévient avant de quitter avec des modifications.
- **Rang d'un nouveau rôle** : on choisit le rôle **sous lequel** il se place (« Rang 05 — juste sous « Agent » »),
  par défaut en bas ; les rôles plus bas descendent d'un rang. On ne place un rôle que **sous le sien** (ou
  juste sous lui). La suppression referme le trou (les rangs restent contigus).
- **Qui gère les rôles (24/11/2026)** : `role:create`, `role:update` et `role:delete` sont des permissions comme les
  autres, que l'Admin accorde depuis cette page. Qui les possède crée, modifie et supprime les rôles de **rang inférieur
  au sien**, **rôles par défaut compris** (Patron, Manageur, Employé) ; seul le rôle système (Admin) n'est jamais modifié
  ni supprimé. Avant : `role:delete` était réservée à l'Admin et les rôles par défaut ne se gérait que par lui.
- **Suppression** : `role:delete`, **seulement si le rôle n'a plus aucun membre** (409 sinon, avec le nombre de membres).
  Plus de rôle d'accueil ni de réaffectation : la fenêtre liste les membres qui restent et sa confirmation est
  désactivée ; on leur attribue d'abord un autre rôle depuis la page Comptes. Un membre = une fiche non supprimée dont
  le compte n'est pas archivé : les comptes archivés ne bloquent pas (ils gardent leur `roleId`, devenu sans effet).
- **Dupliquer** = la fenêtre de création avec « Copier un rôle » présélectionné, placé juste sous la source.
  Une copie n'emporte que des actions que l'on possède, et jamais `role:delete`.
- **Renommer** : rôles `custom` seulement. Le seed retrouve Patron, Manageur et Employé par leur nom : les
  renommer les ferait recréer au prochain `pnpm db:seed`. Pour la même raison, **un rôle par défaut supprimé est recréé
  au prochain `pnpm db:seed`** (le seed est idempotent et ne se souvient pas d'une suppression).
- **Lecture seule** : un rôle que l'on ne peut pas modifier (système, rang égal ou supérieur, ou sans `role:update`)
  affiche une bannière qui dit pourquoi, la liste verrouillée et le récapitulatif ; « Dupliquer » reste proposé.
- **`role:delete` se range comme n'importe quelle action** : on ne l'accorde que si on la possède. Les actions réservées
  au système (`SYSTEM_ONLY_PERMISSIONS` : `transaction-stats:populate`, `import:run`, `audit-log:delete|purge|restore`)
  restent refusées à tout autre rôle (403), l'Admin compris. `role:*` n'est plus refusé.
- **Un Patron déjà créé ne reçoit pas `role:delete` tout seul** : `completeDefaultPermissions` ne complète que les
  ressources sans aucune ligne, et `role` en a déjà. L'Admin coche `role:delete` depuis cette page. Un Patron créé
  à neuf par le seed reçoit `role:*`.

## Règles côté serveur (`RolesServicesImpl`)

| Méthode | Permission | Refus |
|---|---|---|
| `collections()` | `role:read` | — ; rend chaque rôle avec `memberCount` et `editable` (règle de rang calculée serveur) |
| `members(id)` | `role:read` | 404 |
| `create(dto)` | `role:create` | 403 (au-dessus du sien, action non possédée), 409 (nom pris), 404 |
| `update(id, dto)` | `role:update` | 403 (rôle système, rang égal/supérieur, action ajoutée **ou retirée** non possédée, action réservée au système), 409 (nom pris, nom d'un rôle par défaut) |
| `delete(id)` | `role:delete` | 403 (rôle système, rang égal/supérieur), 404, **409 (des membres ont encore ce rôle)** |

- Les permissions se vérifient dans le service (`AccountsServicesImpl`, chargé **à l'appel** dans
  `requireActorRole` : `accounts` importe déjà `roles/services`, un import statique ferait un cycle de modules
  qui détraque aussi les doublures des tests).
- Changer une action que l'on ne possède pas est refusé **dans les deux sens** (ajouter comme retirer).
- Routes : `GET /roles`, `POST /role`, `PATCH` et `DELETE /role/[id]` (sans paramètre), `GET /role/[id]/members`.
  **Liste non paginée** (exception à `convention-api.md` §5) : les rôles sont peu nombreux et tous affichés,
  comme `GET /employees/grades`.
- Le rang unique (index partiel) est décalé par une double mise à jour via des valeurs négatives
  (`shiftLevels`, `repositories/write.ts`) : un seul `level + 1` heurte la ligne voisine.

## Écarts avec la maquette

- **Pages et actions** : la maquette montre 14 pages et 53 actions ; l'interface montre ce que le catalogue du
  code contient (10 pages, 42 actions). Une ressource ajoutée au catalogue **doit** l'être aussi à
  `PERMISSION_SECTIONS` (`constants/permissions.ts`), sinon `constants/tests/permissions.test.ts` échoue. Seule exception : une
  ressource dont toutes les actions sont réservées au système (`import`) n'a pas de ligne. « Décorateurs » (`decorator`) et
  « Marges, taxes et secteurs » (`charges`, que le menu demande) y ont été ajoutées le 27/11/2026 : elles manquaient.
- **Pas de poignée de glisser** : la maquette dessine une poignée sur les rôles personnalisés. Le réordonnancement
  n'existe que par le choix de la position à la création ; déplacer un rôle existant reste à faire.
- Le menu d'actions du champ n'a pas d'icône « effacer » : « Effacer toute la sélection » est dans le pied de liste.
- « depuis le 12/08/2026 » (modale de suppression) : on ne stocke pas la date d'attribution du rôle ; la ligne
  d'un membre ne montre que son nom et le rôle.
- Le sous-titre de la topbar n'est pas posé (la route donne le titre `APP_PAGES.roles`).

## Points ouverts

- Déplacer un rôle existant (changer son rang) : route `move` et glisser-déposer.
- `employees/` affiche le rang d'un grade avec `level` brut (« Rang 00 » pour l'Admin) alors que cette page, comme
  la maquette, part de 01 (`level + 1`) : à harmoniser.
- Journal d'audit : la suppression d'un rôle n'écrit plus `memberCount` ni `reassignedTo` dans le `context` (un rôle
  supprimé n'a plus de membre) ; les anciennes lignes les gardent, leurs libellés restent dans `constants/audit-log.ts`.
- Une copie depuis un rôle plus haut est refusée par le serveur (403) mais « Dupliquer » reste affiché ; le refus
  est annoncé par un toast.
