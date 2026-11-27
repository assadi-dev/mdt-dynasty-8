# RBAC : rôles hiérarchisés et permissions

**Statut** : socle en place (règles, catalogue, vérification), page Rôles en place ([page-roles.md](page-roles.md)), page Comptes à faire
**Décidé** : 2026-10-06 (règles), implémenté jusqu'au 2026-10-17
**Design** : [maquette/decisions/bo-rbac.md](../maquette/decisions/bo-rbac.md)

## Décision

- **Poste = Rôle** : un seul concept, **un seul rôle par membre**. Le « grade » d'un employé est
  son rôle. Pas de champ « poste » à part.
- **Admin** est le seul rôle système (`kind = system`, `level` 0), au-dessus de tout. Le dernier
  Admin ne peut être ni supprimé ni rétrogradé.
- **Patron** est seedé par défaut (`kind = default`, `level` 1). **Le seed lui donne le contrôle total
  (`resource:*`) de chaque ressource du catalogue** (décidé le 27/10/2026) : une action ajoutée plus tard lui est accordée sans nouvelle
  ligne en base. Seule exception, ce que le système se réserve (`SYSTEM_ONLY_PERMISSIONS` : `transaction-stats:populate`, `import:run`,
  `audit-log:delete|purge|restore`) ; `role:*` n'en fait plus partie depuis le 24/11/2026 (`patronPermissionsFactory`,
  `features/roles/services.ts`). Ne vaut que pour un Patron **créé** par le seed : un Patron existant n'a pas `role:delete` tant que
  l'Admin ne la lui a pas accordée. Sa gestion suit la règle « Gérer les rôles » ci-dessous (avant le 24/11/2026 : l'Admin seul).
- **Ressources à accorder (`OPT_IN_RESOURCES`, 27/11/2026)** : `mcp` (`mcp:read`, l'accès ; `mcp:write`, les outils qui
  modifient des données, cf. `serveur-mcp.md`) n'est donnée à **aucun rôle par défaut**,
  Patron compris, ni à la création ni par `completeDefaultPermissions` ; seul le rôle système l'a d'office. Contrairement à
  `SYSTEM_ONLY_PERMISSIONS`, elle s'accorde depuis la page Rôles (section « Plugins » de l'éditeur, « Mon profil » avant le 27/11/2026), selon la règle
  habituelle : on ne donne que les droits qu'on possède.
- **Gérer les rôles (décidé le 24/11/2026)** : `role:create`, `role:update` et `role:delete` sont des permissions comme les
  autres. Qui les possède crée, modifie et supprime les rôles de **rang inférieur au sien**, **rôles par défaut compris** ; **seul le
  rôle système (Admin) n'est jamais modifié ni supprimé**. Un rôle ne se supprime que s'il **n'a plus aucun membre** (409 sinon) : pas de
  réaffectation, on attribue d'abord un autre rôle à ses membres (page Comptes). Le nom d'un rôle par défaut ne se change pas, et un rôle
  par défaut supprimé est recréé au prochain `pnpm db:seed`. Remplace « Admin seul supprime » et « le Patron n'en supprime jamais ».
- **Employé** est seedé par défaut lui aussi (`kind = default`, juste sous le Patron) : le grade
  d'entrée, en consultation seule (`dashboard:read`, `client:read`, `property:read`). Le Patron (et
  tout rang supérieur) **attribue** ce grade et gère ses membres : la gestion d'un membre suit le
  rang seul, quel que soit le `kind` de son rôle (`canManageMember`, `features/employees/services.ts`).
- **Manageur** est seedé par défaut aussi (`kind = default`, `level` 2, entre le Patron et l'Employé,
  qui passe au rang 3) : mêmes permissions de départ que l'Employé (décidé le 23/10/2026), l'Admin les
  fera diverger depuis la page Rôles. Même régime que l'Employé : géré selon le rang, attribuable par
  les rangs supérieurs. Sur une base existante, le seed insère le Manageur au
  rang 2 et décale l'Employé (et les rôles custom) d'un rang (`create` du repository d'écriture).
- Noms, rangs et `kind` des rôles du seed : `DEFAULT_ROLES` (`core/roles.ts`, lu aussi par le badge
  de grade) ; permissions de départ : `features/roles/services.ts`. Le seed retrouve l'Admin par son
  `kind`, les rôles par défaut par leur nom (ils partagent `default`) : renommer un rôle par défaut
  le ferait recréer au prochain `pnpm db:seed` (à revoir avec la page Rôles).
- **Rôles hiérarchisés par rang** (colonne `level`, 0 = le plus haut) : on ne gère que les rôles et membres de rang
  strictement inférieur, et on ne donne que les droits qu'on possède. Le rang trie aussi le
  trombinoscope.
- **Permissions = `resource:action`** (ex. `transaction:create`), stockées en base. Le
  **catalogue d'actions est défini dans le code** : rien ne se crée depuis l'UI.
- Cocher une action coche automatiquement `<resource>:read`.
- **Contrôle total** (24/10/2026) : `<resource>:*` (ex. `link:*`) accorde toutes les actions de la ressource,
  **celles que le code ajoutera plus tard comprises**, sans migration. Dans l'éditeur il prend la place de
  « Tout cocher » : une case « Contrôle total » en tête des actions de la page, avec sa clé `link:*` dessous.
  - **Stockage** : la clé `link:*` seule est écrite dans `role_permissions` (`collapsePermissions`) ; les
    actions qu'elle couvre n'ont pas de ligne. À la lecture (`roleFactory`), elle se **déplie** : `Role.permissions`
    contient `link:*` **et** chacune des actions de `link`, de sorte que `hasPermission`, les `abilities` et le
    menu continuent de chercher une action précise (rien à changer dans les vérifications).
  - **Envoi** : la page envoie `["link:*"]` seul ; le serveur ajoute `:read` et range comme ci-dessus.
  - **Accorder** : un contrôle total se juge sur chacune de ses actions (`canGrant` : il faut les posséder
    toutes) ; `grantablePermissions` ne propose `link:*` qu'à qui a toutes les actions de `link`. Un contrôle
    total qui emporterait une action réservée au système (`audit-log:*`) est refusé à tout rôle, l'Admin compris ; `role:*`, lui, s'accorde
    (24/11/2026) ; l'Admin a toutes les clés par construction.
  - **Éditeur** : tant qu'il est coché, les actions de la page s'affichent cochées et « Inclus », sans se changer
    une à une. Le décocher les laisse cochées (on retire ensuite celles qu'on ne veut pas) ; décocher une action
    ou effacer la page le retire. Il ne compte pas comme une action de plus (« 4 / 42 »). La barre
    d'enregistrement n'affiche qu'une ligne (« Contrôle total ajouté »). « Tout accorder » ne coche pas les contrôles
    totaux (le rôle n'hérite pas d'actions futures sans qu'on l'ait décidé). Copier l'Admin donne ses actions une à
    une ; copier un autre rôle garde son contrôle total.
- **Pas de scope de propriété** : une action autorisée s'applique à toutes les données. Un scope
  « les siennes / toutes » a été proposé puis retiré. Exception : les stats, chacun voit les
  siennes sauf avec `dashboard:read-team-stats`.
- **Interface d'édition** : sélecteur en cascade (page puis actions) avec un « Récapitulatif du
  rôle » toujours visible. Pas de retour aux pilules en ligne.

## Pourquoi

- Poste et rôle séparés prêtaient à confusion.
- Au-delà d'une dizaine d'actions par page, les pilules en ligne deviennent illisibles ; la cascade
  passe à l'échelle, et le récapitulatif garde la vue d'ensemble (sa recherche transversale,
  « supprimer » donne tous les `*:delete`, absorbe un changement de règle RP en une opération).
- Le rôle système n'a **aucune ligne** dans `role_permissions` : il reçoit tout le catalogue par
  construction, donc aussi les actions ajoutées plus tard, sans migration.
- ~~`role:delete` est réservé au rôle système~~ : **retiré le 24/11/2026**. Qui possède `role:delete` supprime les rôles de rang
  inférieur sans membre ; l'Admin l'accorde depuis la page Rôles comme toute autre action.
- `transaction-stats:populate` est réservée au rôle système (01/11/2026, `SYSTEM_ONLY_PERMISSIONS`) : lancer le peuplement du suivi des
  transactions est une opération de maintenance, pas un droit d'équipe. La ressource `transaction-stats` (`read`, `populate`) est
  rangée dans la section « Tableau de bord » de l'éditeur de rôles ; comme `role`, elle n'a pas de contrôle total, et le Patron
  seedé n'a que `transaction-stats:read`. La clé est dans une ressource neuve plutôt que dans `dashboard` : un rôle qui a déjà
  `dashboard:*` en base l'aurait reçue (un contrôle total se déplie à la lecture, actions futures comprises).

## Règles

- **Les droits se vérifient uniquement dans les `services.ts`**, via
  `AccountsServicesImpl.requirePermission("resource:action")` (ou `requireUser()`). Jamais dans un
  repository, et jamais seulement dans l'UI ou `proxy.ts`, qui ne font qu'un contrôle d'affichage ou
  optimiste.
- Erreurs : `UnauthenticatedError` (401), `ForbiddenError` (403), `ValidationError` (400), dans
  `lib/errors.ts`.
- `RolesServicesImpl.canManage(actor, target)` : personne ne gère le rôle système ; l'Admin gère tous les autres ;
  un autre rôle gère les rôles (`default` et `custom`) de rang plus grand que le sien (avant le 24/11/2026 : `custom` seulement).
- `RolesServicesImpl.canGrant(actor, requested)` : l'Admin peut tout donner ; sinon chaque
  permission demandée doit être détenue par l'acteur et ne pas être réservée au système.
- Une clé stockée qui n'est plus au catalogue (action retirée du code) est ignorée à la lecture.
- Nom et rang d'un rôle sont uniques **parmi les rôles non supprimés** (suppression douce : un rôle
  supprimé libère son nom et son rang).
- Chaque nouvelle feature ajoute ses actions à `PERMISSION_CATALOG`.

## Catalogue en code (17 actions)

| Ressource | Actions |
|---|---|
| `account` | `read`, `create`, `delete`, `block`, `reset-password`, `assign-role` |
| `employee` | `read`, `create`, `update`, `update-photo`, `delete` |
| `role` | `read`, `create`, `update`, `delete` (`delete` : rôles sans membre, de rang inférieur) |
| `dashboard` | `read`, `read-team-stats` |

Clés validées avec l'utilisateur : `account:*` et `employee:*`. Les autres ressources prévues
(`property`, `featured-property`, `gallery`, `transaction`, `client`, `availability`,
`accounting`, `supply`, `impound`) sont des **propositions non validées**.

## Où dans le code

- Catalogue : `features/roles/entities/permissions.ts`
- Règles de rang et seed : `features/roles/services.ts` (`canManage`, `canGrant`, `withImpliedRead`,
  `seedDefaults`)
- Tables : `database/drizzle/schemas/roles.ts` (`roles`, `role_permissions`)
- Vérification : `features/accounts/services.ts` (`requireUser`, `requirePermission`)

## Points ouverts

- **Règle du dernier Admin** : décidée, pas encore posée (à faire avec les actions supprimer /
  changer de rôle).
- Page **Comptes** : pas encore implémentée. Page **Rôles & permissions** : en place, cf.
  [page-roles.md](page-roles.md) (le catalogue compte désormais 42 actions : le tableau plus haut est en retard).
- **Journal d'audit** : toute action sensible doit y écrire, la feature `audit/` n'existe pas encore.
- Comptes en attente de validation : faut-il une action `account:validate` ? Non tranché.
- Actions de Comptabilité, Fournitures et Fourrière : à définir.
