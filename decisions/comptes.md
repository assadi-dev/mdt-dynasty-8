# Comptes (page `/admin/accounts`)

Liste des comptes de connexion et actions d'accès (suspendre, lever, rôle, mot de passe) en place · 31/10/2026 · `features/accounts/`, `app/(private)/admin/accounts/`

## Décision

- **La page Comptes est la vue « accès » des membres de l'agence**, pas une seconde gestion des
  employés. Un compte est toujours porté par une fiche (`decisions/employes.md`) : il **naît et part
  avec elle**. « Créer un compte » (barre d'outils, le seul bouton or plein, ajouté le 31/10/2026 à la
  demande) ouvre **la fenêtre d'ajout de la page Employés** à l'identique (fiche puis compte, en deux
  étapes ; `employee:create` **et** `account:create`) ; il se supprime d'ici comme de là-bas (cf.
  « Supprimer »).
- **Liste** : `GET /api/v1/accounts` (`AccountsServicesImpl.collections`, droit `account:read`, pas
  `employee:read`). Une ligne = un compte non archivé porté par une fiche non supprimée ; l'identité
  (prénom, nom) vient de la fiche, qui fait foi. Aucune donnée RH (IBAN, téléphone, naissance).
  **Photo** (02/11/2026) : la ligne porte `photoUrl`, l'adresse stable du fichier de la fiche
  (`toMediaUrl(medias.key)`, jointure sur `medias` dans `findPage`), `null` sans photo ; la colonne Compte
  l'affiche dans son cadre or (`PersonAvatar`, les initiales à défaut ou si l'image ne charge pas), et les
  fenêtres de la page Employés ouvertes depuis la liste en montrent la photo dans leur en-tête. `user.image` n'est
  pas utilisé.
  Colonnes : Compte (photo ou monogramme, « Prénom Nom », identifiant, pastille « Vous »), Rôle, Statut (Actif /
  Suspendu), Dernière connexion, Créé le. Recherche : prénom, nom, identifiant. Filtres : statut
  (`active` / `suspended`), rôles (`roleIds`). Tri : nom, identifiant, dernière connexion, création
  (par défaut, le plus récent d'abord).
- **Dernière connexion** = début de la **session ouverte** la plus récente. L'app ne garde pas
  d'historique des connexions : une session fermée (déconnexion, suspension, nouveau mot de passe)
  ne laisse rien, d'où « — ». Au tri, « pas de session » vaut le 1/1/1970 (en dernier quand on trie
  du plus récent au plus ancien).
- **Actions de ligne** (menu « ⋮ »), dans l'ordre : « Suspendre » (`account:suspend`) ou « Lever la
  suspension » (`account:unsuspend`), « Attribuer un rôle » (`account:assign-role`), « Réinitialiser le
  mot de passe » (`account:reset-password`), « Déconnecter tous les appareils »
  (`account:revoke-sessions`), « Modifier » (`employee:update`), puis **« Supprimer », toujours en
  dernier** (`employee:delete` **et** `account:delete`, `canDelete`). **Le compte connecté n'a aucune action**
  (« Mon profil », et l'API refuserait).
- **Supprimer** = `EmployeesServicesImpl.delete` (`DELETE /api/v1/employee/[id]`, la fiche du compte) :
  le compte disparaît de la base (sessions comprises), la fiche est archivée ; ventes, locations et
  clients restent. Même confirmation que la page Employés (`DeleteEmployeesModal`, `alertdialog`), même
  règles (rang, dernier Admin, sa propre fiche), même toast (« Employé supprimé. »). Les deux droits
  restent exigés : un rôle qui n'a que `account:delete` ne voit pas l'action (cf. « Permissions
  doubles » dans `employes.md`). Pas d'anonymisation de la fiche (point ouvert d'`employes.md`).
- **Déconnecter tous les appareils** (31/10/2026, à la demande) : `POST /api/v1/employee/[id]/revoke-sessions`
  → `EmployeesServicesImpl.revokeSessions` (204) ferme toutes les sessions du compte ; le mot de passe ne
  change pas. Nouvelle clé **`account:revoke-sessions`** (« Déconnecter partout » dans l'éditeur de
  rôles), mêmes refus que le mot de passe : fiche sans compte, sa propre fiche (« Mon profil › Déconnecter
  tous les appareils »), rang supérieur. Confirmation simple ; la liste se recharge (« Dernière
  connexion » passe à « — »).
- **Modifier** (31/10/2026, à la demande) : **la fenêtre « Modifier la fiche » de la page Employés**, à
  l'identique (fiche, et grade si `account:assign-role`). La ligne d'un compte ne porte pas la fiche
  entière : `EditAccountModal` la lit d'abord (`GET /employee/[id]`, `useFetchEmployee`), avec un
  indicateur puis « Réessayer » en cas d'échec. Droit `employee:update` (qui implique `employee:read`).
- **Les fenêtres de suspension, de levée, de rôle, de modification et de suppression sont celles de la page Employés**, ouvertes sur la
  fiche du compte (`toEmployeeTarget`). Leurs props sont typées `EmployeeAccountTarget` (id, nom, rôle
  du compte) au lieu d'`Employee`. Elles appellent `useEmployeeMutation`, qui invalide aussi
  `ACCOUNTS.collection` (comme toute mutation d'employé : nom, rôle, suspension, existence du compte).
- **Mot de passe** : `POST /api/v1/employee/[id]/password` → `EmployeesServicesImpl.changePassword`
  (route ajoutée). Fenêtre en deux temps : confirmation, puis le mot de passe généré, montré **une seule
  fois** avec un bouton de copie ; un faux clic à côté ne la ferme pas. Les sessions sont **toujours**
  fermées (la maquette proposait un interrupteur : écarté, le service ne le permet pas).
- **Choix du rôle** : `GET /employees/grades` accepte désormais `employee:read` **ou** `account:read`
  (filtre « Rôle » et fenêtre « Attribuer un grade » de la page Comptes).

## Actions groupées et « Tout déconnecter » (31/10/2026, à la demande)

- **Sélection** : cases à cocher (page affichée) dès qu'un droit d'action groupée existe ; **son propre
  compte ne se coche pas** (`canSelectRow` de `DataTable`, case désactivée, « tout cocher » la saute).
- **Barre d'actions**, dans l'ordre : « Suspendre » (les seuls comptes actifs cochés), « Lever la
  suspension » (les seuls suspendus), « Attribuer un rôle » (un même grade pour tous),
  « Déconnecter », puis « Supprimer », toujours en dernier. Mêmes fenêtres que les actions de ligne (celles d'Employés, qui
  acceptent une liste) ; la sélection se vide à la réussite.
- **Attribuer un rôle à plusieurs** : nouvelle route `POST /api/v1/employees/role { ids, roleId }` →
  `EmployeesServicesImpl.changeRoleMany`, un par un et dans l'ordre (le « dernier Admin » voit les
  rétrogradations précédentes), `{ success, fail }`. Le grade est vérifié une fois (inconnu : 404, trop
  haut : 403, toute la demande refusée) ; un employé qui a déjà ce grade compte comme réussi. La fenêtre
  « Attribuer un grade » d'Employés prend une liste (`useChangeEmployeeRoleModal`) : pour un seul, le
  grade actuel ; pour plusieurs, leur nombre et leurs noms. Toasts réussite / avertissement / erreur
  comme les autres actions multiples.
- **Déconnecter plusieurs comptes** : `POST /api/v1/employees/revoke-sessions { ids }` →
  `EmployeesServicesImpl.revokeSessionsMany`, un par un, mêmes règles que pour un compte (sa propre
  fiche, rang supérieur, sans compte : en `fail`), `{ success, fail }`. Même confirmation que l'action
  de ligne (`RevokeAccountSessionsModal`, qui reçoit une liste) ; toasts réussite / avertissement /
  erreur.
- **Tout déconnecter** (barre d'outils, `account:revoke-sessions`) : `POST /api/v1/employees/revoke-all-sessions`
  → `EmployeesServicesImpl.revokeAllSessions` ferme les sessions de **tous les comptes connectés que l'on
  gère** (même règle de rang que pour un compte ; un Admin les gère tous ; un compte sans rôle est
  visé), **sauf la sienne**, et rend `{ count }`. Confirmation en `alertdialog` (elle coupe l'accès de
  toute l'équipe) ; toast « N comptes déconnectés. » ou « Aucun compte connecté à déconnecter. ».

## Permissions (tranché le 31/10/2026)

Le commit `0b22376` (24/10) avait remplacé `account:block` par `account:suspend|unsuspend|ban|unban`
au catalogue sans toucher aux services, qui vérifiaient encore `account:block` (typecheck cassé).

- Suspendre (`suspend`, `suspendMany`) : **`account:suspend`** ; lever (`lift`, `liftMany`) :
  **`account:unsuspend`**. La page Employés a un droit par sens (`canSuspend`, `canLift`).
- Changer le rôle : **`account:assign-role`** ; `employee:assign-role` est retiré du catalogue.
- Déconnecter un compte de tous ses appareils : **`account:revoke-sessions`** (ajoutée le 31/10/2026). Le
  Patron l'a par son contrôle total (`account:*`) ; un rôle custom doit la recevoir.
- `account:ban` / `unban` et `employee:suspend` / `unsuspend` restent au catalogue **sans usage** : sens
  à définir (ou à retirer).
- Un rôle dont la base porte encore `account:block` perd ce droit (clé inconnue du catalogue) : le
  rééditer dans « Rôles & permissions ».

## Écarts avec la maquette (`XrvD4`)

Maquette non relue cette fois (quota pen.dev atteint) : implémenté depuis `maquette/decisions/bo-comptes.md`.

- Pas de panneau de détail (Rôle, Sécurité, Activité, zone de danger) : à faire.
- Pas de filtre « Archivés » : un compte supprimé disparaît de la base (`decisions/employes.md`).
- Création : la fenêtre d'ajout d'Employés (fiche + compte) plutôt que `cDgvC` (prénom, nom,
  identifiant, rôle seulement), qui ne demande ni genre ni téléphone, obligatoires sur la fiche. La suppression reprend la confirmation d'Employés, pas la fenêtre `r4lyKt` (colonnes Effacé /
  Conservé, identifiant à retaper, « Bloquer plutôt ») : à aligner si la maquette doit faire foi.
- Suspension : début, fin ou durée indéterminée (fenêtre d'Employés), pas les choix 24 h / 7 j / 30 j.
- La fenêtre de rôle garde les textes d'Employés (« grade ») : le grade est le rôle du compte.

## Où dans le code

- `features/accounts/` : `listAccountsSchema`, `AccountSchema`, `AccountCollectionSchema`,
  `findPage` (`repositories/read.ts`), `collections` (`services.ts`).
- `app/api/v1/(accounts)/accounts/route.ts`, `app/api/v1/(employees)/employee/[id]/password/route.ts`.
- `app/(private)/admin/accounts/` : page, hooks, colonnes, fenêtre du mot de passe, tests.
- `components/shared/Roles/grade-badge.tsx` : la pastille de rôle, partagée par Employés et Comptes.

## Points ouverts

- Panneau de détail d'un compte (maquette `XrvD4`, 360 px).
- Sens de `account:ban` / `unban` (bannissement définitif distinct de la suspension ?).
- Composants de page importés par une autre page (fenêtres d'Employés) : la convention ne prévoit que
  `components/shared/`, qui ne peut pas porter de mutation. À ranger si une troisième page en a besoin.
- Comptes en attente de validation (`account:validate`) : toujours en suspens.
