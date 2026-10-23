# Page « Rôles & permissions »

**Statut** : en place (24/10/2026) — liste, éditeur, création, duplication, suppression avec réaffectation, onglet Membres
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
- **Suppression** : `role:delete` (Admin seul). Un rôle qui a des membres exige un **rôle d'accueil** (jamais
  le rôle Admin, jamais le rôle supprimé) ; par défaut le rôle juste en dessous. Les comptes, archivés compris,
  passent au rôle d'accueil dans la même transaction que la suppression douce.
- **Dupliquer** = la fenêtre de création avec « Copier un rôle » présélectionné, placé juste sous la source.
  Une copie n'emporte que des actions que l'on possède, et jamais `role:delete`.
- **Renommer** : rôles `custom` seulement. Le seed retrouve Patron, Manageur et Employé par leur nom : les
  renommer les ferait recréer au prochain `pnpm db:seed`.
- **Lecture seule** : un rôle que l'on ne peut pas modifier (système, par défaut, rang égal ou supérieur) affiche
  une bannière qui dit pourquoi, la liste verrouillée et le récapitulatif ; « Dupliquer » reste proposé.
- **`role:delete` ne se range dans aucun autre rôle**, même par l'Admin (refus 403) : c'est ce qui garantit que
  seul le rôle système supprime un rôle.

## Règles côté serveur (`RolesServicesImpl`)

| Méthode | Permission | Refus |
|---|---|---|
| `collections()` | `role:read` | — ; rend chaque rôle avec `memberCount` et `editable` (règle de rang calculée serveur) |
| `members(id)` | `role:read` | 404 |
| `create(dto)` | `role:create` | 403 (au-dessus du sien, action non possédée), 409 (nom pris), 404 |
| `update(id, dto)` | `role:update` | 403 (rang égal/supérieur, action ajoutée **ou retirée** non possédée, action réservée au système), 409 (nom pris, nom d'un rôle par défaut) |
| `delete(id, dto)` | `role:delete` | 403, 400 (membres sans rôle d'accueil, accueil = soi ou Admin), 404 |

- Les permissions se vérifient dans le service (`AccountsServicesImpl`, chargé **à l'appel** dans
  `requireActorRole` : `accounts` importe déjà `roles/services`, un import statique ferait un cycle de modules
  qui détraque aussi les doublures des tests).
- Changer une action que l'on ne possède pas est refusé **dans les deux sens** (ajouter comme retirer).
- Routes : `GET /roles`, `POST /role`, `PATCH` et `DELETE /role/[id]` (`?reassignToId=`), `GET /role/[id]/members`.
  **Liste non paginée** (exception à `convention-api.md` §5) : les rôles sont peu nombreux et tous affichés,
  comme `GET /employees/grades`.
- Le rang unique (index partiel) est décalé par une double mise à jour via des valeurs négatives
  (`shiftLevels`, `repositories/write.ts`) : un seul `level + 1` heurte la ligne voisine.

## Écarts avec la maquette

- **Pages et actions** : la maquette montre 14 pages et 53 actions ; l'interface montre ce que le catalogue du
  code contient (10 pages, 42 actions). Une ressource ajoutée au catalogue **doit** l'être aussi à
  `PERMISSION_SECTIONS` (`constants/permissions.ts`), sinon `constants/tests/permissions.test.ts` échoue.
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
- Journal d'audit : création, modification et suppression d'un rôle sont des actions sensibles, mais la feature
  `audit/` n'existe pas.
- Une copie depuis un rôle plus haut est refusée par le serveur (403) mais « Dupliquer » reste affiché ; le refus
  est annoncé par un toast.
