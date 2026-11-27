---
paths:
  - "features/accounts/**"
  - "features/roles/**"
  - "features/employees/**"
  - "features/mcp/**"
  - "lib/auth*.ts"
  - "lib/redirection.ts"
  - "lib/routes.ts"
  - "proxy.ts"
  - "core/roles.ts"
  - "**/creer-admin/**"
  - "app/api/auth/**"
  - "database/drizzle/seed.ts"
---

# Droits, authentification et comptes

### RBAC — règles décidées

- **Poste = Rôle** : un seul concept, un seul rôle par membre. Le « grade » d'un employé est
  son rôle.
- **Admin** est le seul rôle système, au-dessus de tout ; le dernier Admin ne peut être ni
  supprimé ni rétrogradé.
- **Patron** : rôle seedé par défaut avec le **contrôle total** (`resource:*`) de chaque ressource (sauf ce que le système se réserve : `transaction-stats:populate`, `import:run`, `audit-log:delete|purge|restore` ; et sauf les ressources à accorder depuis la page Rôles, `OPT_IN_RESOURCES` : `mcp`, que seul le rôle système a d'office), gérable comme les autres rôles de rang inférieur ; `seedDefaults` ne modifie jamais un Patron déjà créé, et `completeDefaultPermissions` (appelée par `pnpm db:seed`) se borne à lui **ajouter** le contrôle total des ressources sur lesquelles il n'a encore aucune ligne (une page ajoutée au catalogue depuis sa création), sans rien retirer ni redéfinir ; même règle pour le Manageur et l'Employé, jamais pour l'Admin ni les rôles `custom`.
  **Gérer les rôles (décidé le 24/11/2026)** : `role:create`, `role:update` et `role:delete` s'accordent comme toute autre action ; qui les possède crée, modifie et supprime les rôles de rang inférieur au sien, **rôles par défaut compris** (seul l'Admin, rôle système, n'est jamais modifié ni supprimé). Un rôle ne se supprime que s'il **n'a plus aucun membre** (409 sinon, pas de réaffectation : on attribue d'abord un autre rôle à ses membres depuis les Comptes). Le nom d'un rôle par défaut ne se change pas (le seed le retrouve par son nom).
- **Manageur** : rôle seedé par défaut (rang 2, entre le Patron et l'Employé), mêmes permissions de
  départ que l'Employé, gérable selon le rang comme tout rôle.
- **Employé** : rôle seedé par défaut (grade d'entrée, sous le Manageur, consultation seule),
  gérable selon le rang comme tout rôle (modifiable, supprimable sans membre), attribuable par les rangs
  supérieurs (`DEFAULT_ROLES`, `core/roles.ts`).
- **Rôles hiérarchisés (rang)** : on ne gère que les rôles/membres de rang inférieur et on
  ne donne que les droits qu'on possède. Le rang trie aussi le trombinoscope.
- **Permissions = `resource:action`** stockées en base (ex. `transaction:create`).
  Le **catalogue d'actions est défini dans le code** ; rien n'est créé depuis l'UI.
  Cocher une action coche automatiquement `:read`. **Contrôle total** : `resource:*` (ex. `link:*`)
  accorde toutes les actions de la ressource, celles ajoutées plus tard comprises ; il remplace « Tout
  cocher » dans l'éditeur de rôle, se range seul en base et se déplie à la lecture (`role:*` s'accorde comme les
  autres ; seul un contrôle total qui emporterait une action réservée au système est refusé, `audit-log:*`).
- **Pas de scope de propriété** : une action autorisée s'applique à toutes les données.
  Exception : les stats — chacun voit les siennes sauf `dashboard:read-team-stats`.
- Clés validées : `account:read|create|delete|suspend|unsuspend|reset-password|revoke-sessions|assign-role` (`account:ban` / `unban` au catalogue, sens à définir),
  `employee:read|create|update|update-photo|delete`. Les autres ressources (`property`,
  `featured-property`, `gallery`, `transaction`, `client`, `availability`, `accounting`,
  `supply`, `impound`, `role`…) sont des **propositions non validées**.

### Authentification et RBAC — implémentation

- **Better Auth** (`lib/auth.ts`) : email + mot de passe (8 car. min., aucune autre règle de composition ; `lib/password-policy.ts`), `disableSignUp`,
  cookies préfixés `dynasty8`, rate limit en base (connexion : 5/min), route
  `app/api/auth/[...all]`. Client navigateur : `lib/auth-client.ts`.
- Champs ajoutés à `user` : `roleId`, `archivedAt`. **Le blocage d'un compte n'est plus porté par
  `user`** (plus de `banned`, `banReason` ni `banExpires`, décidé le 22/10/2026) :
  il se lit dans la table `employee_suspensions` (suspension en cours = débutée, sans fin ou fin pas
  atteinte ; `database/drizzle/utils/suspensions.ts`). Un hook de création de session refuse un compte
  archivé (`ACCOUNT_ARCHIVED`) ou suspendu (`ACCOUNT_BLOCKED`) ; `AccountsServicesImpl` refuse aussi, à
  chaque requête, un compte suspendu ou archivé qui a déjà une session ouverte. **Pas de changement de mot de passe forcé**
  (règle supprimée) : un mot de passe temporaire reste valable tant que son titulaire ne le
  change pas.
- **RBAC maison** : tables `roles` (nom, rang `level` — 0 = le plus haut —, `kind`
  `system|default|custom`, suppression douce) et `role_permissions`. Catalogue typé dans
  `features/roles/entities/permissions.ts` ; le rôle `system` (Admin) reçoit tout le
  catalogue sans ligne en base ; seules les actions de `SYSTEM_ONLY_PERMISSIONS` lui sont réservées.
- **Assistants IA (MCP)** : `POST /api/mcp`, jeton OAuth vérifié par `requireMcpAuth` ; son `sub` passe dans
  `AccountsServicesImpl.runAsUser`, que `getCurrentUser` lit à la place du cookie (mêmes contrôles : compte archivé,
  suspendu, rôle). Les actions sensibles du compte exigent toujours le cookie. Page d'autorisation `/autorisation`. **Tout l'accès demande `mcp:read`** (le rôle
  système l'a d'office), vérifiée à chaque requête dans `McpServicesImpl.handle` (403 sinon, jetons déjà émis compris) ; `/autorisation` ne propose alors que de
  revenir à l'application. Qui l'a génère un jeton à son nom (de 1 h à 12 mois, ou « Jamais » = 10 ans) dans « Mon profil › MCP » (`POST /api/v1/mcp-token`,
  `account.mcp-token-created`) ; sans elle, l'onglet est masqué. **Écrire demande en plus `mcp:write`** (opt-in elle aussi) et la permission de la donnée :
  seuls `set_transaction_status` et `set_many_transactions_status` écrivent (statut des locations et ventes, `transaction:update`).
- **Vérification des droits** : uniquement dans les `services.ts`, via
  `AccountsServicesImpl.requireUser()` / `requirePermission("resource:action")`, qui lèvent
  `UnauthenticatedError` (401) ou `ForbiddenError` (403).
  Ces erreurs, et `ValidationError` (400), sont dans `lib/errors.ts` et héritent des
  classes HTTP de `core/http/http-errors.ts` : `handleApiError` en tire le statut et une
  `reason` stable (`ERROR_REASON`).
  Règles de rang : `RolesServicesImpl.canManage` / `canGrant` / `withImpliedRead`.
- **proxy.ts** : contrôle optimiste du cookie sur `/dashboard/*`, redirection vers
  `/connexion?callbackUrl=…` (`lib/routes.ts`).
- **Premier Admin** : `SEED_ADMIN_EMAIL=… SEED_ADMIN_GENDER=male|female pnpm db:seed` (nom,
  téléphone : `SEED_ADMIN_NAME`, `SEED_ADMIN_PHONE`) ; sans `SEED_ADMIN_PASSWORD`, un mot
  de passe généré est affiché une fois. Refusé si un Admin
  existe déjà. Alternative : la page `/creer-admin` (`app/(setup)/`, hors `(public)`) en
  **deux étapes** — 1. le compte (email, mot de passe), 2. la fiche employé (prénom, nom,
  genre, téléphone obligatoires ; date de naissance et IBAN facultatifs) —,
  accessible **uniquement tant qu'aucun compte de rôle `system` n'existe** (sinon retour à
  `/connexion`) ; en sens inverse, `(public)` renvoie vers elle tant qu'il n'y a pas d'Admin
  (`redirectIfNoAdminAccount` / `redirectIfAdminAccountExists`, `lib/redirection.ts`).
  L'email du premier Admin est libre (format email seulement, forcé en minuscules).

### Comptes et employés

- **Employé** = fiche RH (nom, prénom, genre — obligatoire —, secteurs, affectation (zones, facultative, plusieurs), IBAN, téléphone, photo 3:4).
  **Compte** = son login optionnel (0..1) ; un compte est toujours rattaché à un employé
  (`employees.userId`). Le grade n'est pas sur la fiche : c'est le rôle du compte lié. Login = email en minuscules ; convention des comptes employés : `prenom.nom@dynasty8.us`.
- **Bloquer** (action normale) : motif obligatoire, durée (une fin, ou indéterminée jusqu'à la levée), déblocage auto, coupe les sessions.
- **Supprimer** (par un administrateur) = archiver + anonymiser : identité/login/mdp effacés ; ventes, biens, clients
  et journal d'audit conservés et rattachés à « Compte supprimé #000X ».
  **Se supprimer soi-même** (Mon profil › Préférences, mot de passe redemandé) : le compte
  disparaît de la base, la fiche employé est archivée (`deletedAt`) ; le dernier Admin ne le peut pas.
- **Mot de passe** : l'admin ne le choisit jamais ; mot de passe temporaire généré, affiché
  une fois. Aucun changement forcé : le titulaire peut le changer, rien ne l'y oblige.
- Toute action sensible écrit dans le **journal d'audit**.
