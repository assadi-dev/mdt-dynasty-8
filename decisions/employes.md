# Employés (fiche RH)

Modèle, repositories et services de gestion (créer, modifier, supprimer, mot de passe, photo, grade, liste paginée) en place côté serveur ; routes de lecture et de création, et tableau de la page Employés en place, actions à faire · 17/10/2026, mis à jour le 21/10/2026 · `features/employees/`, `database/drizzle/schemas/employees.ts`

## Décision

- **Employé** = fiche RH (table `employees`). **Compte** = son login (table `user`, Better Auth).
  Depuis le 21/10/2026, un employé a **toujours** un compte : le créer crée son compte, le
  supprimer le supprime (cf. « Gestion des employés »). La base reste tolérante (`userId`
  nullable) pour une fiche archivée ou antérieure à cette règle. Un compte est **toujours**
  rattaché à un employé.
- Le lien est `employees.userId` (nullable, unique, FK `set null`) : la clé est côté fiche, la
  table `user` générée par Better Auth n'est pas touchée. Supprimer un compte délie la fiche
  (`userId` = null) ; la fiche est alors supprimée en douce (`deletedAt`).
- **Pas de colonne « grade »** sur `employees` : le grade est le rôle du compte lié
  (`user.roleId`). Un employé sans compte n'a donc pas de grade.
- Colonnes : `firstName`, `lastName`, `gender` (enum `male` | `female`), `birthDate` (`date`,
  sans fuseau), `phone`, `iban`, `photoId`, `...timestamps` (suppression douce).
  **Prénom, nom et genre sont obligatoires en base** (`NOT NULL`, migration `0004`) ; le genre
  est aussi obligatoire dans le DTO (`newEmployeeSchema`) et le formulaire de création, il ne
  se devine jamais (ni d'un nom, ni par défaut). Téléphone, date de naissance et IBAN restent
  facultatifs en base ; le téléphone est exigé par le DTO (« Mon profil » le réclame à chaque
  enregistrement).
- **Secteurs** : plusieurs par employé, table `employee_sectors` (`employeeId`, `sector`,
  clé primaire composée). Libellé libre pour l'instant : le catalogue n'est pas défini.
- **Affectation** (09/11/2026) : les **zones** (table `zones`, cf. `zones.md`) où l'employé travaille. Relation **plusieurs-à-plusieurs**
  (un employé dans plusieurs zones, une zone avec plusieurs employés) par la table de jointure `employee_zones` (`employeeId`, `zoneId`,
  clé primaire composée, FK en cascade, index sur `zoneId` pour « les employés d'une zone » ; migration `0032_zones`). **Facultative** :
  pas de ligne = aucune affectation, et l'API rend `zones: []` (jamais `null`). Une table de jointure plutôt qu'une colonne
  tableau d'ids : la base garantit que chaque zone existe. **Lue** par `Employee.zones` (`{ id, name }`, dans l'ordre du nom : le nom
  voyage avec la fiche, pour que le tableau et le panneau n'exigent pas `zone:read`), **écrite** par `zoneIds` (les ids seuls) à la
  création (absent : aucune) et à la modification (`[]` efface l'affectation, absent la laisse telle quelle) ; au plus **20 zones** (`EMPLOYEE_ZONES_MAX`), doublons retirés, écrite dans la **même transaction** que la fiche.
  Le service vérifie chaque zone par `ZonesServicesImpl.getById` (`BadRequest` 400 pour une zone inconnue ou supprimée, comme
  `properties` pour son type et sa catégorie) : **affecter exige donc `zone:read`** en plus de `employee:create` / `employee:update`.
  Une zone **supprimée en douce** n'est plus rendue (les lectures joignent `zones` et filtrent `deletedAt`), sa ligne de jointure reste.
  Ni « Mon profil » ni le trombinoscope ne l'exposent.
  **Champ « Affectation » du formulaire d'ajout** (09/11/2026) : un `MultiComboboxField` facultatif, dernière rangée de l'**étape 2**
  (la dernière : le compte de connexion), **après le mot de passe** (demandé le 09/11/2026 : il était d'abord à l'étape 1) ; habillage
  `LUX_MULTI_COMBOBOX` (`lux-field.ts`), jetons en pastilles or (trois au plus, puis « +N autres »), aucune zone choisie à l'ouverture,
  `zoneIds` validé avec les champs de l'étape. Les zones viennent de `GET /api/v1/zones`
  (`orderBy=name`, une page de 100, `useEmployeeZoneOptions`, services `zones.api.ts` / `zones.queries.ts` de la page). **Sans `zone:read`
  (403), le champ n'est pas proposé** (pas d'erreur à chaque ouverture, pas de nouvelle tentative) ; une panne du chargement le remplace par
  un message, sans bloquer la saisie ; sans zone définie, un message le dit. **La page Comptes n'a pas son propre formulaire** : « Créer un
  compte » ouvre la même fenêtre `EmployeeFormModal`, elle a donc le champ sans rien de plus. Le formulaire de **modification** de la fiche
  n'a pas encore le champ (l'API sait déjà modifier l'affectation). **Pas dessiné dans la maquette** (`s518m2`, Pencil injoignable le
  09/11/2026) : à reporter dans la trame.
  **Affichage** (09/11/2026) : le **tableau** a une colonne « **Zone** » juste après « Grade » (les noms séparés par une virgule, tronqués avec
  le texte entier en info-bulle ; **« Non affecté »** en italique atténué sans zone ; non triable, masquable par « Colonnes »), et le
  **panneau de détail** une section « **Affectation** » (intitulé « Zone » ou « Zones » selon le nombre, « Non affecté » sans zone) entre
  les coordonnées et le compte. Un **filtre « Zone »** multiple dans la barre d'outils (`?zoneIds=a,b`, comme le filtre « Grade » : `zoneIds`
  est un paramètre de la liste, relu par `listParam`) : l'employé est affecté à **l'une** des zones cochées (OU, sans doublon), une zone
  supprimée en douce ne compte pas ; ses choix viennent de `GET /api/v1/zones` et, **sans `zone:read`, il n'est pas proposé** (comme le champ du
  formulaire). Pas d'option « Non affecté » dans le filtre pour l'instant.
- **Photo** : un fichier de la table unique `medias` (cf. `medias.md`), liée par
  `employees.photoId` → `medias.id` (FK `set null`). Pas encore branchée à l'upload. **Servie par
  `Employee.photoUrl`** (22/10/2026) : le repository de lecture joint `medias` (un média supprimé en
  douce ne compte pas) et rend la clé (`EmployeeRow.photoKey`) ; le service la signe en lecture
  (`StorageServicesImpl.presign`, `download`, `EMPLOYEE_PHOTO_URL_EXPIRES` = 1 h, un calcul local), dans
  la liste comme dans la fiche. `null` sans photo, ou si la signature échoue (l'erreur est journalisée,
  l'employé s'affiche sans photo plutôt que de faire échouer la liste).
- **Pas de matricule** : la fiche n'en porte pas (colonne et séquence retirées par la
  migration `0003`). L'IBAN prend sa place dans « Mon profil » (tuile et champ verrouillé).
- **Nom** : la fiche (`firstName`, `lastName`) fait foi ; `user.name` (le nom de la session
  Better Auth) en est le **miroir au format « prénom nom »**. Il est posé à la création du
  compte et **resynchronisé à chaque modification** du prénom ou du nom
  (`AccountsServicesImpl.syncMyAccountName`, appelé par `updateMyProfile`). L'app affiche le
  nom de la fiche (`getCurrentUser`) ; `user.name` ne sert qu'à défaut de fiche.

## Pourquoi

- Une fiche RH existe indépendamment de l'accès à l'application (employé sans compte), et un
  compte sans fiche n'aurait pas d'identité.
- Le grade n'est pas dupliqué sur la fiche : une seule source de vérité (`user.roleId`), pas
  de changement du RBAC ni de l'auth.
- Séquence plutôt que « dernier + 1 » dans le code : pas de course entre deux créations.

## Règles

- Création d'un compte = création de sa fiche (`createWithPassword` crée les deux). Better
  Auth et Drizzle n'ont pas de transaction commune : si la fiche échoue, le compte est supprimé.
- `accounts` lit la fiche par jointure directe sur la table (`findEmployeeByUserId`), jamais
  via `EmployeesServicesImpl` : `employees` dépend déjà d'`accounts` (`requireUser`).
- Se modifier soi-même (prénom, nom, date de naissance, téléphone) ne demande qu'une session ;
  IBAN et grade sont en lecture seule pour l'employé (réservés à un administrateur). Les
  secteurs ne sont pas affichés dans « Mon profil » (non exploités dans cette version).
- La synchronisation du nom agit sur le **compte connecté** uniquement (pas de `userId` en
  paramètre) : un service ne peut pas renommer le compte d'un autre. Fiche et compte sont deux
  écritures sans transaction commune ; la fiche est écrite d'abord, donc un échec du compte
  laisse l'affichage juste et un nouvel enregistrement resynchronise.
- Les lectures filtrent `deletedAt` ; `employees_user_id_unique` laisse plusieurs fiches déliées.

## Gestion des employés (serveur, 21/10/2026)

**Better Auth est appelé par le service, pas par un repository** (décision explicite, exception à
`convention-code-metier.md` §0) : créer, supprimer, changer le mot de passe, renommer et changer le
rôle d'un compte sont des fonctions privées de `features/employees/services.ts` qui passent par
`auth.$context` (pas de plugin admin : `password.hash`, `internalAdapter.createUser` /
`linkAccount` / `deleteUser` / `updatePassword` / `updateUser` / `deleteUserSessions`, comme
`accounts`). Les repositories d'`employees` n'écrivent que la fiche. Le service orchestre fiche et
compte, ce qu'un repository ne peut pas faire proprement (Better Auth et Drizzle n'ont pas de
transaction commune).

| Méthode | Permissions | Ce qu'elle fait |
|---|---|---|
| `getById`, `collections` | `employee:read` | lecture ; la liste est paginée par `features/paginations` (cf. `pagination.md`) |
| `create` | `employee:create` **et** `account:create` | compte (Better Auth) puis fiche ; le grade (`roleId`) doit être de rang inférieur ; identifiant = `login` ou `prenom.nom` déduit du nom, suffixe `@dynasty8.us` ; mot de passe fourni, sinon généré et rendu **une seule fois** |
| `update` | `employee:update` | modification partielle de la fiche ; le nom du compte suit (« prénom nom ») ; on peut modifier sa propre fiche |
| `delete` | `employee:delete` **et** `account:delete` | supprime le compte (sessions et comptes suivent), puis archive la fiche (`deletedAt`, `userId` à null) |
| `deleteMany` | mêmes droits, vérifiés une fois | `delete` pour chaque id, **un par un et dans l'ordre**, résultat `{ success, fail }` (ci-dessous) |
| `changePassword` | `account:reset-password` | mot de passe temporaire **généré** (jamais choisi), sessions du compte fermées, rendu une seule fois |
| `updatePhoto` | **l'employé lui-même, sans permission** ; sinon `employee:update-photo` (ou `employee:*`) et un rang inférieur ; le rôle système sur tous (02/11/2026) | pose un média (`photoId`, doit être une image) ou le retire (`null`) ; l'ancienne photo est supprimée de S3 et de `medias`, y compris quand un autre la remplace |
| `changeRole` | `account:assign-role` | change `user.roleId` |
| `suspend(id, { reason, startedAt?, endedAt })` | `account:suspend` | suspend l'employé dès maintenant, jusqu'à `endedAt` (`null` : durée indéterminée) (cf. « Suspension ») |
| `suspendMany({ ids, reason, startedAt?, endedAt })` | `account:suspend`, vérifié une fois | `suspend` pour chaque id, **un par un et dans l'ordre**, résultat `{ success, fail }` |
| `lift(id)` | `account:unsuspend` | lève la suspension avant son terme |
| `liftMany({ ids })` | `account:unsuspend`, vérifié une fois | `lift` pour chaque id, **un par un et dans l'ordre**, résultat `{ success, fail }` |
| `suspensions(id)` | `employee:read` | l'historique des suspensions de l'employé, la plus récente d'abord |

Règles communes :

- **Rang** : on ne gère que les membres de rang inférieur (`RolesServicesImpl.canManage`), on ne
  donne qu'un grade de rang inférieur dont on possède les droits (`canGrant`). Un **Admin** gère
  tous les membres, Admin compris ; la règle « dernier Admin » (ni supprimé, ni rétrogradé :
  `Conflict`) le protège. Un employé sans compte ou sans rôle n'a pas de rang : la permission suffit.
- **Soi-même** : supprimer, changer son mot de passe ou son grade par ce service est refusé
  (`Conflict`) : « Mon profil » s'en charge (mot de passe redemandé). Modifier sa fiche reste permis ;
  **la photo** se change sans permission pour soi-même ; pour un autre, `employee:update-photo` et un rang inférieur (voir `updatePhoto`).
- **Ordre des écritures** (pas de transaction commune) : `create` écrit le compte puis la fiche, et
  défait le compte si la fiche échoue (pas de login sans fiche) ; `delete` supprime le compte
  **avant** la fiche : si la fiche échoue ensuite, plus personne ne peut se connecter et l'appel se
  rejoue (la fiche, déliée, n'a plus de compte à supprimer) ; `update` écrit la fiche (qui fait foi)
  puis renomme le compte.
- **Nettoyage de la photo** : fait après la pose de la nouvelle, au mieux. Un échec (S3 injoignable)
  ne fait pas échouer la mise à jour : il laisse un fichier orphelin sur S3.
- **Suppression = compte supprimé pour de bon + fiche archivée** (l'identité reste sur la fiche
  archivée), comme « se supprimer soi-même » ; ce n'est pas l'« archiver + anonymiser » de
  `CLAUDE.md`. Les futures tables (ventes, clients) doivent pointer vers `employees.id`, **pas**
  vers `user.id`, pour que l'historique survive à la suppression du compte.

Vérifié sur une base jetable (migrations réelles, vrai Better Auth, vrai `EmployeesServicesImpl`) :
connexion avec le mot de passe généré, refus de l'ancien après `changePassword`, sessions fermées,
suppression du compte et de ses lignes, jointures et liste paginée (28 vérifications).

## Suspension (22/10/2026)

Une **suspension** est une décision RH datée : un motif, un début et une fin (ou aucune : durée
indéterminée). Elle a sa table, `employee_suspensions` (migrations `0012` et `0013`), qui est **l'unique
source** du blocage de la connexion (règle du 22/10/2026, migration `0014`) : les colonnes `banned`,
`ban_reason` et `ban_expires` de `user` sont supprimées, le compte ne porte plus aucun blocage. Une suspension est **en
cours** quand elle a débuté et n'a pas de fin, ou que sa fin n'est pas atteinte
(`database/drizzle/utils/suspensions.ts` : `activeSuspension`, `hasActiveSuspension`), et cette définition
est lue à trois endroits : le **hook de session** de `lib/auth.ts` (connexion refusée, `ACCOUNT_BLOCKED`),
le **contrôle de chaque requête** (`AccountsServicesImpl.getCurrentUser` : un compte suspendu n'a plus
d'accès même avec une session déjà ouverte, une requête de plus par appel) et la **liste des employés**
(filtre « Statut » et pastille `account.suspended`).

- **Table** (`database/drizzle/schemas/employee-suspensions.ts`) : `id`, `employeeId` (FK → `employees`,
  cascade), `reason` (texte), `startedAt`, `endedAt`, `createdAt`, `updatedAt`. **Pas de suppression
  douce** (pas de `deletedAt` : `createdUpdatedTimestamps`, extrait de `timestamps`). Plusieurs lignes
  par employé : un historique, pas un état.
- **`endedAt` est facultatif** (22/10/2026, migration `0013` : la colonne accepte `null`) : une fin
  **prévue**, ramenée à l'instant de la levée quand on lève plus tôt, ou **`null` pour une durée
  indéterminée** (jusqu'à la levée). Avant cette date la fin était obligatoire.
- **`startedAt` se choisit, sans jamais viser le futur** : absent, la suspension commence à l'instant
  de l'appel ; un jour passé date une décision déjà prise. Le DTO et la fenêtre refusent un début futur.
  Depuis que le blocage se lit dans la table (et non plus dans un champ du compte posé à l'appel), une
  suspension **programmée** deviendrait possible sans tâche planifiée : la condition `startedAt <= now`
  est déjà dans `activeSuspension`. Il resterait à autoriser le début futur dans le schéma et le
  sélecteur, et à fermer les sessions ouvertes à l'échéance (le contrôle des requêtes les refuse déjà).
  Non demandé : non fait.
- **En cours** = débutée, et sans fin ou `endedAt` pas atteinte. Rien à purger à l'échéance : la
  connexion et les requêtes rouvrent d'elles-mêmes, et `suspensions(id)` calcule `active` avec la
  même règle (`null` : toujours active). `lift` ramène aussi à l'instant de la levée une suspension
  sans fin.
- **`suspend`** : motif (1 à 500 caractères), début (date ou texte ISO, pas dans le futur, facultatif) et
  fin (date ou texte ISO dans le futur, ou `null` ; **jamais omise** : une suspension sans fin se
  demande). Refus : fiche
  sans compte, sa propre fiche, rang supérieur (même règle que les autres actions), déjà suspendu (une
  suspension échue ou levée ne compte pas). **Une seule écriture décisive** : la ligne d'historique, qui
  *est* le blocage (plus de compte à bloquer ni à rouvrir, donc plus d'écriture croisée Better Auth /
  Drizzle à compenser). Les sessions ouvertes du compte sont fermées ensuite, **au mieux** : leur échec
  est journalisé et ne fait pas échouer une suspension déjà posée, puisque le contrôle des requêtes
  refuse déjà ce compte.
- **`lift`** : la fin de la suspension en cours est ramenée à l'instant de l'appel, c'est tout : le
  compte se rouvre aussitôt, sans rien défaire sur `user`. Refus : fiche sans compte, rang supérieur,
  pas suspendu (aucune suspension en cours).
- **`suspendMany`** : un même motif, un même début et une même fin pour la sélection (1 à 100, comme la suppression
  multiple) ; une raison par employé refusé, « La suspension a échoué. » pour une panne.
- Le dernier Admin n'a pas de règle propre ici : seul un Admin gère un Admin, et personne ne se
  suspend soi-même.
- `Employee.account.suspended` garde sa forme, mais se lit maintenant dans l'historique (sous-requête
  `exists` du repository de lecture, `EmployeeAccountRow.suspended`), comme le filtre « Statut ». Le
  détail de la suspension (motif, fin) se lit par `suspensions(id)`, pas sur l'objet `Employee`.
- Vérifié sur une base jetable (migrations réelles, vrai Better Auth, vrais repositories) : tri de
  l'historique, clé étrangère, cascade, fin ramenée à la levée sans toucher les suspensions échues,
  `updatedAt` mis à jour, filtre « Suspendus » / « Actifs » (15 vérifications) ; puis, après la
  migration `0013`, une suspension sans fin et un début passé : colonne nullable, filtres,
  connexion refusée puis acceptée après la levée, une échue qui garde sa fin (12 vérifications) ;
  enfin, après la migration `0014` (colonnes `banned`, `ban_reason` et `ban_expires` supprimées), la table comme seule
  source : hook de session (connexion refusée tant qu'une suspension sans fin court, rouverte à la levée
  et à l'échéance sans rien purger), contrôle de `accounts`, filtre et pastille de la liste, fiche
  archivée ignorée (23 vérifications).
- **Routes** (22/10/2026) : `POST /api/v1/employee/[id]/suspend { reason, startedAt?, endedAt }` (200 +
  l'employé ; 409 sa propre fiche, sans compte ou déjà suspendu ; 403 rang supérieur) et
  `POST /api/v1/employees/suspend { ids, reason, startedAt?, endedAt }` (200 + `{ success, fail }`) ;
  pour la levée, `POST /api/v1/employee/[id]/lift` (sans corps, 200 + l'employé ; 409 pas suspendu ou
  sans compte, 404, 403 rang supérieur) et `POST /api/v1/employees/lift { ids }` (200 + `{ success, fail }`,
  une raison par employé refusé, « La levée de la suspension a échoué. » pour une panne).
- **Fenêtre « Suspendre »** (22/10/2026, page Employés) : **une seule fenêtre** (`SuspendEmployeesModal`,
  `useSuspendEmployeesModal`, 560 px, fermeture par faux clic désactivée), ouverte par « Suspendre » du
  menu de ligne (un employé) et par « Suspendre » de la barre de sélection (plusieurs, mêmes dates et
  même motif ; la sélection se vide à la réussite). Champs, dans l'ordre : l'interrupteur **« Durée
  indéterminée »** (`SwitchField`, `LUX_SWITCH`) **au-dessus des dates**, puis **Début** et **Fin**
  (`DatePickerField`, `LUX_DATE_PICKER`) côte à côte dès `sm` et l'un sous l'autre en vue mobile, puis le
  **Motif** (la table le porte, il reste obligatoire). Interrupteur coché, la **Fin est grisée**
  (« Jusqu'à la levée », elle n'est pas masquée : `DatePickerField` reçoit une prop `disabled`) et son
  astuce disparaît ; la date de fin déjà choisie reste en mémoire si on le décoche, mais `toSuspendDto`
  l'ignore et le schéma ne la réclame plus. Le début vaut aujourd'hui par défaut
  et ne va pas plus loin qu'un an en arrière ; la fin va d'aujourd'hui à cinq ans et **le jour choisi est
  compris** (le compte rouvre le lendemain). La fin n'est jamais indéterminée d'office : sans date ni
  interrupteur, le formulaire la réclame. Le schéma du formulaire est `suspendEmployeeFormSchema` (des jours
  `AAAA-MM-JJ`) ; à l'envoi `toSuspendDto` (page Employés) les convertit en instants **dans le fuseau
  du navigateur** : début d'aujourd'hui = absent (le serveur date l'instant, sans écart d'horloge),
  jour passé = son minuit, fin = minuit du lendemain, indéterminée = `null`. Mutations `suspend` /
  `suspendMany` : la liste se recharge toujours, les fiches suspendues aussi ; mêmes toasts que la
  suppression (réussite, erreur avec raisons sans doublon, avertissement en échec partiel). Pas de
  maquette pour cette fenêtre (la maquette Comptes `cz9ss` propose 24 h / 7 j / 30 j / indéfinie / date,
  les deux sélecteurs et l'interrupteur ont été demandés ensuite) : à reporter dans Pencil si besoin.
- **« Lever la suspension »** (22/10/2026, page Employés) : une **confirmation unique** (`LiftSuspensionsModal`,
  `useLiftSuspensionsModal`, `ConfirmModalContent`, icône lecture, 448 px, pas une alerte : lever ne
  détruit rien) ouverte par l'action de ligne et par l'action de la barre de sélection. Titre « Lever la
  suspension ? » ou « Lever la suspension de N employés ? », les noms « Prénom Nom » résumés
  (`toNamesSummary`), et le rappel que le compte rouvre aussitôt et que la suspension reste dans
  l'historique, sa fin ramenée à maintenant. **Action de ligne** : elle prend la place de « Suspendre »
  dans le menu d'un compte suspendu (droit `account:unsuspend`, `canLift`) ; l'ordre est modifier,
  supprimer, puis suspendre ou lever. **Barre de sélection** : « Suspendre », « Lever la suspension »,
  « Supprimer », chacune selon son droit **et selon ce qui est coché** (`isSuspendable`, `isLiftable`) :
  que des comptes actifs, « Suspendre » seule ; que des comptes suspendus, « Lever la suspension »
  seule ; une sélection mêlée, les deux. Chacune ne reçoit que les employés qu'elle concerne (la
  fenêtre de suspension n'en liste pas des déjà suspendus), « Supprimer » les reçoit tous. Une fiche sans
  compte n'a rien à suspendre ni à rouvrir (comme dans le menu de ligne) : sélectionnée seule, il ne
  reste que « Supprimer ». La barre suit les cases, une action apparaît ou disparaît à chaque
  (dé)cochage. Le serveur refuse toujours un employé hors de l'état visé (une suspension levée entre-temps
  par un collègue) avec sa raison, sans empêcher les autres. Mutations `lift` /
  `liftMany` : mêmes invalidations et mêmes toasts que la suspension. La barre flottante
  (`SelectionActionBar`, partagée) passe à la ligne en vue mobile (`w-max`, plafonnée à l'écran) : avec
  trois actions elle débordait à 390 px.
- Reste à faire : `GET /employee/[id]/suspensions` (route) et la lecture de l'historique dans
  l'interface (panneau de détail : motif et fin de la suspension en cours), et l'écriture dans le
  journal d'audit (qui suspend, qui lève, quand) quand `audit/` aura sa table.

## Formulaires et tableau : identifiant, email, téléphone, ordre des actions (23/10/2026)

> **Bouton retiré (23/10/2026)** : le bouton « Vérifier » n'est plus dans le formulaire d'ajout (retiré par
> le propriétaire du projet). Tout le reste de ce qui suit existe encore, **sans être branché à l'écran** : la
> route `check-login`, `EmployeesServicesImpl.checkLogin`, `checkEmployeeLoginApi`, `useCheckEmployeeLogin`
> (délai de 1,5 s), `LoginCheckButton`, `lib/delay.ts` et `loginCheck` dans `useEmployeeForm`. Le formulaire
> n'interroge plus le serveur avant l'envoi : c'est `create` seul qui refuse un identifiant déjà pris (409).
> À supprimer ou à reprendre : voir « Points ouverts ».

**Vérifier l'identifiant** (formulaire d'ajout, étape du compte). L'identifiant reste **modifiable à la main**
et pré-rempli `prenom.nom` (prénom et nom **entiers**, jamais d'initiale : `toEmployeeLogin` ne l'a jamais
fait). Un `a.berdah` ne vient donc que d'un prénom « A » laissé seul dans le champ, ou d'un identifiant écrit
à la main, qui se fige ensuite même si le nom change. Un bouton **« Vérifier »** est posé **sur la ligne du
libellé « Email »**, collé à droite et centré (`labelAddon` d'`InputField`, 104 × 24 px, largeur fixe) ; le champ
ne garde que le domaine. Un clic demande au serveur si l'identifiant est libre ; **« Vérifier la validité de
l'email »** s'affiche en info-bulle au survol et au focus clavier.

- **Route** `GET /api/v1/employees/check-login?login=` → `200 { email }` s'il est libre, `409` s'il est pris
  (même message que la création : `assertEmailAvailable` sert les deux), `400` s'il est invalide (même schéma
  `loginSchema` que la création). Mêmes droits que la création (`employee:create` **et** `account:create`) :
  sans eux on pourrait sonder quels comptes existent. Ne crée rien.
- **Délai de 1,5 s avant la requête** (`LOGIN_CHECK_DELAY_MS`, `use-check-employee-login.ts`) : au clic la
  vérification passe tout de suite « en attente » (le spinner tourne), mais le serveur n'est interrogé que
  1,5 s plus tard (mesuré : la requête arrive à ~1 530 ms). **Pendant ce délai la vérification s'annule** :
  si l'identifiant change (frappe, ou nom qui change et réécrit l'identifiant pré-rempli) ou si la fenêtre se
  ferme, aucune requête ne part (`wait` de `lib/delay.ts`, annulable par `AbortController`). Revenir à la
  fiche sans toucher à l'identifiant n'annule pas : le résultat reste valable et s'affiche au retour.
- **Quatre états** : repos (« Vérifier »), attente (spinner `LoaderSpinner`, bouton inactif), succès vert
  (« Disponible »), danger corail (« Indisponible », la raison est écrite sous le champ). Cliquer après un
  résultat revérifie. **Un résultat ne vaut que pour l'identifiant vérifié** : il retombe au repos dès que
  l'identifiant change (frappe, ou pré-remplissage quand le nom change), et une réponse qui arrive après un
  changement ne s'applique pas. Revérifier le même identifiant efface d'abord l'ancien refus.
  Le bouton est inactif par `aria-disabled` et un clic qui ne fait rien, **pas par `disabled`** : celui de
  `TooltipTrigger` ne désactive que l'info-bulle, et un second clic relancerait la requête.
- **Une indication, pas une porte** : « Ajouter l'employé » reste possible quel que soit le résultat, c'est
  `create` qui tranche (un compte peut être créé entre-temps). Pas de toast : le résultat est dans le bouton
  et sous le champ.

**Copier l'email du compte** (panneau de détail, « Compte de connexion »). Le côté gauche de la zone (icône et
email) est un bouton : un clic copie l'email et affiche le toast « Email copié. » ; **« Copier » s'affiche en
info-bulle** au survol et au focus clavier, et une icône de copie apparaît au bout de l'email. L'état du compte
(Actif / Suspendu) reste à part, non copiable. Entrée et Espace copient aussi.

**Téléphone « 555-XXXX »** (formulaires d'ajout et de modification, page Employés seulement). Le préfixe `555-`
est **affiché dans le champ, verrouillé**, en texte atténué sans fond (`PhoneField`,
`components/shared/Inputs/`) ; on ne saisit que ce qui suit.

- **Saisie** : des chiffres, **sans limite de nombre** ; lettres, espaces et séparateurs sont ignorés ; les zéros
  du début sont gardés. Un numéro entier collé perd son préfixe quand il est écrit avec un séparateur (`555-1728`,
  `555 1728`, `(555) 1728`) ; sans séparateur (`5551728`) on ne peut pas dire où finit le préfixe, il reste tel quel.
- **Envoi** : le formulaire garde ce qui suit le préfixe, `toPhone` le complète en `555-XXXX` à l'envoi
  (`toCreateEmployeeDto`, `toProfileChanges`). Le schéma du formulaire (`phoneSuffixSchema`) exige des chiffres,
  sans longueur imposée ; **la seule borne est celle de l'API** : le numéro entier tient dans 20 caractères, soit
  16 chiffres, dite à la validation (message sous le champ) et non à la frappe.
- **Modification** : `toEditEmployeeDefaults` montre ce qui suit `555` (`555-0101`, `555 0101` → `0101`). Un
  numéro qui ne commence pas par 555 ou n'a rien après (« 06 12 34 56 78 », vide) donne un **champ vide** : la
  fiche demande un numéro valide au lieu de réécrire en silence une valeur illisible. Un numéro inchangé n'est
  pas renvoyé.
- **L'API ne change pas** : elle garde son format large (`PHONE_PATTERN`) ; « Mon profil », le premier Admin et
  les clients saisissent toujours un numéro entier. Le préfixe pourrait s'étendre à ces formulaires.

**Refus du serveur à l'ajout** (23/10/2026). Quand « Ajouter l'employé » est refusé (identifiant déjà pris,
grade refusé…), le message s'affiche en **alerte sous le champ mot de passe**, comme celle du formulaire de
connexion (`ServerErrorAlert`, `placement="below"` : marge dessus, dans l'enveloppe qui se déplie), et **le
formulaire se secoue** (`useShakeOnError`, ±10 px en 0,5 s, extrait d'`AnimatedForm` pour servir aux deux).
L'alerte porte le message de l'API pour un refus (4xx, écrit pour l'utilisateur) et un texte générique pour une
panne (jamais de détail technique). Elle disparaît au début de l'envoi suivant, ce qui secoue de nouveau deux
refus identiques de suite (une requête réelle laisse le temps d'afficher l'état « en cours »), et au retour à la
fiche. **Le toast reste affiché en plus** (convention : toute action faillible a son toast) ; il se retire du
hook si l'alerte suffit. Sous `prefers-reduced-motion` la secousse est coupée, l'alerte reste.

**Ordre des actions** : dans le menu « ⋮ » d'une ligne, « Suspendre » (ou « Lever la suspension ») d'abord,
puis « Attribuer un grade », « Affecter à un secteur », « Changer la photo », « Modifier », puis « Supprimer » **toujours en dernier** ;
la barre d'actions groupées (« Suspendre », « Lever la suspension », « Affecter à un secteur », « Supprimer ») et le pied du panneau de détail
suivent la même règle. Règle écrite dans `convention-requetes.md`
(« Ordre des actions »).

**Affecter à un secteur** (11/11/2026) : l'affectation d'un employé (ses **zones**, plusieurs) se change **depuis le menu « ⋮ » de la ligne et
depuis la barre d'actions groupées** (même action que « Affecter à un secteur » des marges, `page-charges.md`). **Une seule fenêtre**
(`AssignEmployeeZonesModal`, `useAssignEmployeeZonesModal`, 480 px, un faux clic à côté ne la ferme pas), bâtie sur `ConfirmModalContent` : le titre
(« Affecter 3 employés à un secteur »), les noms des employés visés (`EmployeeNamesList`, partagée avec la suppression), puis **un menu déroulant à
choix multiple « Secteurs »** (`ZonesMultiSelect`, il reste ouvert pour en cocher plusieurs ; le bouton écrit « Nord +1 »). **Le choix remplace
l'affectation actuelle** (la phrase de la fenêtre le dit) : pour **un** employé, le menu part de ses secteurs actuels et confirmer exige un changement ;
pour **plusieurs**, il part vide et confirmer exige d'avoir touché au menu (leurs affectations actuelles sont toutes remplacées, y compris celles qui
diffèrent). **Tout décocher retire l'affectation** (le bouton devient « Retirer l'affectation », une phrase l'explique) : il n'y a pas de choix « Aucun ». Un
employé passe par `PATCH /employee/[id]` avec `zoneIds` (`assignZone`), plusieurs par **`POST /api/v1/employees/zones { ids, zoneIds }`**
(`EmployeesServicesImpl.setZonesMany`, `employee:update` et `zone:read` pour désigner les zones ; **`zoneIds` obligatoire même vide** : ne rien envoyer
répond 400, ce n'est pas « retirer »). La route traite les employés **un par un**, dans l'ordre, avec la règle de `update` (rang inférieur ; sa propre
fiche est permise) ; réponse `200` `{ success, fail }` (un employé refusé ou introuvable est en `fail` avec sa raison), une zone inconnue refuse toute
la demande (400). **Droit : `employee:update` ET `zone:read`**, calculé côté serveur (`canAssignZone`) : sans lui, ni l'action de ligne ni celle de la barre ;
les cases existent dès qu'une action de la barre est permise. Elle ne dépend pas du compte (une fiche sans compte est affectable). La liste des employés
et la fiche se rechargent à la réussite ; la sélection se vide, et **la fenêtre reste ouverte avec le choix fait** si l'API refuse. **Vocabulaire** : le
reste de la page dit encore « Zone » / « Affectation » (colonne, filtre, formulaire) ; la nouvelle action dit « secteur », comme l'onglet « Secteurs »
de la page Marges, taxes et secteurs.

**Attribuer un grade** (28/10/2026) : action de ligne seulement (ni sélection multiple, ni panneau de détail),
réservée à `account:assign-role` et aux fiches avec un compte (le grade est le rôle du compte). Elle ouvre
`ChangeEmployeeRoleModal` : le **grade actuel** de l'employé (`GradeBadge`, instantané pris à l'ouverture),
un select « Nouveau grade » et « Confirmer ». Le select ne propose que les grades `assignable`, **sans le
grade actuel** (l'attribuer ne changerait rien) ; il part vide, confirmer sans choix affiche « Choisissez un
grade. ». Une mutation à part, `changeRole` (`POST /employee/[id]/role`, toast « Grade attribué. »), recharge
la liste, la fiche et le trombinoscope ; un refus du serveur (rang, dernier Admin, son propre compte) laisse la
fenêtre ouverte avec son toast d'erreur. Le champ « Grade » de « Modifier la fiche » reste en place.

## Comptes système masqués de la liste (31/10/2026)

La liste des employés (`collections`, `GET /api/v1/employees`) **ne montre jamais les employés dont le
compte a un rôle de type `system`** (Admin), quel que soit l'utilisateur, Admin compris. La règle est
décidée par le service (`findPage(params, { excludeRoleKinds: ["system"] })`) et appliquée par le
repository **dans la clause `where`** (sous-requête sur `roles`), donc à la page comme au total : la
pagination et « N employés » restent justes. Une fiche sans compte ou sans rôle reste listée.
Non concernés : la fiche seule (`GET /employee/[id]`, que la page Comptes lit pour « Modifier »), le
trombinoscope, la page Comptes, et le filtre « Grade », qui propose encore le grade Admin (il ne
trouvera personne).

## Où dans le code

- `database/drizzle/schemas/employees.ts` ; `database/drizzle/schemas/employee-suspensions.ts` ; `database/drizzle/schemas/medias.ts` ; migrations `0002_employees_medias.sql` (tables), `0003_drop_matricule.sql`, `0004_gender_required.sql`, `0012_employee_suspensions.sql`, `0013_employee_suspensions_open_ended.sql`, `0014_user_drop_ban_columns.sql`.
- `features/employees/` (`dto`, `entities`, `repositories`, `services.ts`) :
  `getMyProfile`, `updateMyProfile`, et la gestion : `getById`, `collections`, `create`,
  `update`, `delete`, `deleteMany`, `changePassword`, `updatePhoto`, `changeRole`, `suspend`, `suspendMany`, `lift`, `liftMany`, `suspensions`. Tests :
  `tests/management.test.ts` (Better Auth simulé), `tests/validator.test.ts`.
- `features/paginations/` : la liste (cf. `pagination.md`).
- `features/accounts/` : `findEmployeeByUserId`, `createWithPassword` (compte + fiche, premier Admin).
- `lib/full-name.ts` : `splitFullName` (nom complet → prénom + nom) et, pour **l'affichage du nom
  d'une personne, toujours « Prénom Nom »** (décidé le 22/10/2026), `toFullName` et `toInitials`
  (« Dominic Weston », « DW ») : l'utilitaire global des pages Employés et Clients et du nom du compte
  (`user.name`), qui remplace `joinFullName` et les `toFullName` / `toInitials` propres à chaque page
  (la page Employés affichait « Nom Prénom », monogramme compris). Le tri de la colonne Employé reste
  par nom de famille (`lastName`) ; l'ordre Nom / Prénom des champs du formulaire n'a pas changé.
- `lib/temporary-password.ts` : `generateTemporaryPassword` (serveur seulement), partagé par `accounts` et `employees`.

## Mise en route d'une base

`pnpm db:migrate`, puis création du premier Admin (page `/creer-admin` ou seed) : son compte et
sa fiche naissent ensemble. Il n'y a pas de reprise de comptes sans fiche : le script
`db:backfill-employees` a été retiré, car il aurait dû inventer un genre (obligatoire) ; un
compte antérieur aux fiches se recrée ou se complète à la main en base.

## Points ouverts

- **Code de la vérification d'identifiant sans écran** (23/10/2026) : le bouton est retiré du formulaire mais
  la route `GET /employees/check-login`, le service, l'appel API, le hook, le composant et `lib/delay.ts` sont
  encore là (testés, non utilisés). `employee-form.tsx` garde aussi un import (`LoginCheckButton`) et une
  variable (`loginCheck`) inutilisés. À supprimer d'un bloc, ou à garder pour un autre écran.

- **Routes API et page Employés** (21/10/2026) : `GET /api/v1/employees` (liste paginée),
  `GET /api/v1/employee/[id]`, `POST /api/v1/employee` (201, `{ employee, temporaryPassword }`) en place ;
  la page `/employes` affiche le tableau partagé (`DataTable`, cf. `data-table.md`) branché sur l'API
  réelle : recherche, tri (par défaut **`createdAt` décroissant**, les derniers ajoutés d'abord),
  colonnes masquables, sélection, **filtre « Grade » à choix multiple** (`roleIds=a,b` ; les choix
  viennent de `GET /api/v1/employees/grades`, qui exige `employee:read` et non `role:read`, et rend les
  rôles du plus haut rang au plus bas par `RolesServicesImpl.list`). Le filtre `roleId` (un seul grade)
  est devenu `roleIds` (un ou plusieurs). **Filtre « Statut »** (Tous / Actifs / Suspendus,
  `status=active|suspended`) à la place de `hasAccount` : un compte est **suspendu** tant que son
  blocage court : une ligne de `employee_suspensions` en cours (débutée, sans fin ou fin pas atteinte ;
  cf. « Suspension »). Le filtre et la pastille `account.suspended` la lisent par la même sous-requête
  (`activeSuspension`, repository de lecture) ; une fiche sans compte compte parmi les actifs.
  **« Ajouter un employé »** (bouton or, tout à droite de la barre après « Colonnes »,
  `employee:create` et `account:create`) ouvre la fenêtre d'ajout (`EmployeeFormModal` →
  `EmployeeForm`, `POST /api/v1/employee`) : Nom*, Prénom*, Grade* (seulement les grades
  `assignable`, « Stagiaire · Rang 06 »), Genre (seul sur sa rangée, Homme ou Femme), N° Téléphone*,
  IBAN (majuscules). Le formulaire est **en deux étapes**, repérées par des pastilles numérotées
  **sans libellé** (`FormStepper`, `components/shared/Stepper/`) : 1. la fiche (« Suivant » la valide), 2. le compte de
  connexion, **sans en-tête ni interrupteur** (un employé a toujours un compte), un champ par rangée :
  **Email**, dont seul l'identifiant se saisit : le **domaine est verrouillé**, affiché en suffixe
  `@<ACCOUNT_EMAIL_DOMAIN>` (`core/accounts.ts`). L'identifiant est pré-rempli `prenom.nom` pendant la
  saisie du nom tant qu'on ne le modifie pas (`toEmployeeLogin`, `lib/employee-login.ts`, partagé
  avec le service) ; minuscules, chiffres, `.` `-` `_` (40 caractères au plus), un email collé en
  entier perd son domaine. Le service compose `identifiant@domaine` (`toEmployeeEmail`) ; et Mot de
  passe **généré dans le navigateur** (`lib/generate-password.ts`, Web Crypto,
  12 caractères sans ambiguïté), en lecture seule, à
  régénérer ou copier ; il part avec la fiche et n'est montré qu'ici. Pas de bouton « Annuler » (la
  croix ferme la fenêtre) ; « Retour » à la 2e étape. Fenêtre de 600 px. **Le formulaire ne
  s'envoie qu'à la 2e étape, par « Ajouter l'employé »** : aucun bouton n'est `submit`, et « Suivant »
  et « Ajouter » sont deux éléments distincts (`key`). Corrigé le 21/10/2026 : React réutilisait le
  même `<button>` en passant son `type` à `submit` pendant la validation asynchrone de « Suivant », et
  le clic finissait en envoi dès l'arrivée à l'étape 2. Le DTO de création reçoit `login`, la partie
  avant `@` : rétabli le 22/10/2026 après un essai d'email libre (`email`), abandonné. Pas de secteurs ni de date
  de naissance. `GET /api/v1/employees/grades` rend pour chaque grade `assignable`, calculé par la
  même règle que la création (`canAssign`) ; `RolesServicesImpl.list` rend donc les rôles avec
  leurs permissions.
  **Sélection** : cocher des lignes ouvre la barre d'actions
  groupées avec « Suspendre » et « Lever la suspension » (`account:suspend`, `account:unsuspend`) et « Supprimer »
  (`employee:delete` et `account:delete`) ; chacune n'apparaît qu'avec ses droits (`getEmployeeAbilities`, calculé par
  `page.tsx`), et sans aucun des deux, pas de cases. « Supprimer » est
  **branché** (voir « Suppression » ci-dessous), ainsi que « Suspendre » (22/10/2026 : fenêtre début /
  fin / durée indéterminée / motif, cf. « Suspension ») et « Lever la suspension » (22/10/2026).
  **Actions de ligne** (22/10/2026) : dernière colonne, un seul composant (`createActionsColumn`)
  qui reçoit le tableau d'actions, dans l'ordre **suspendre, modifier, supprimer** — ou **lever la
  suspension** à la place de « Suspendre » pour un compte déjà suspendu ; **la suppression est toujours en
  dernier** (ordre changé le 23/10/2026, règle écrite dans `convention-requetes.md`, « Ordre des actions »)
  (`components/table/<verbe>-employee-action.tsx`, `createEmployeeColumns`). Chacune suit son droit
  (`employee:update`, `employee:delete` + `account:delete`, `account:suspend`, `account:unsuspend`) ; « Suspendre » est omise
  pour une fiche sans compte et pour un compte déjà suspendu ; sans aucun droit, pas de colonne. Toutes
  sont branchées (« Modifier » ci-dessous, « Supprimer », « Suspendre » et « Lever la suspension » le
  22/10/2026).
  **« Changer le mot de passe » retiré des actions** (22/10/2026, à la demande) : plus de composant,
  de droit `canChangePassword` ni de libellé côté page. Le service `changePassword` et la permission
  `account:reset-password` servent la page Comptes (`POST /employee/[id]/password`, 31/10/2026, cf. `comptes.md`). Colonnes : Employé, Grade, IBAN, Téléphone, Ajouté le, Modifié le (masquée).
  **Pas de colonne Secteurs** : non exploités dans cette version (décision du 21/10/2026).
  **Modifier la fiche** (22/10/2026, overlay `tZBT8`, 560 px de large) : **un seul formulaire**
  (`EditEmployeeForm`, `useEditEmployeeForm`), sans étapes, ouvert par l'action « Modifier » avec
  l'employé de la ligne. Mêmes champs et même mise en forme que l'étape 1 de l'ajout — Nom / Prénom,
  Grade seul, Genre seul sur sa rangée (Homme ou Femme), N° Téléphone / IBAN, **pas de secteurs** —
  puis le rappel « le grade est le rôle du compte » et un seul bouton « Enregistrer » (pas
  d'« Annuler »). **Les deux formulaires partagent leurs champs** : `EmployeeProfileFields`
  (`components/form/`, un bloc générique sur leurs valeurs communes) et `useEmployeeGradeOptions`
  (les grades `assignable`, plus le grade actuel de l'employé, même s'il n'est pas attribuable).
  Le schéma du formulaire est `editEmployeeSchema` (fiche + `roleId`, tout prérempli). À l'envoi,
  seul ce qui a changé part (`toProfileChanges`) : la fiche à `PATCH /api/v1/employee/[id]`
  (`employee:update`), le grade à `POST /api/v1/employee/[id]/role` (`account:assign-role`), dans
  cet ordre, par la mutation `update` ; un seul toast. Rien de changé : la fenêtre se ferme sans
  requête. Le grade est **verrouillé** sans `account:assign-role` (`canChangeRole`) et pour une
  fiche sans compte (« Sans grade »). Si le grade est refusé après la fiche (sa propre fiche, le
  dernier Admin), la fiche est déjà enregistrée : erreur affichée, listes rechargées. Pas de date de
  naissance : la maquette n'en a pas. Texte du rappel écrit sans la maquette sous les yeux (Pencil
  déconnecté le 22/10/2026) : à comparer avec `tZBT8`.
  **Suppression** (22/10/2026), unique et multiple, comme les Clients : **une seule fenêtre de
  confirmation** (`DeleteEmployeesModal`, `role: "alertdialog"`, `useDeleteEmployeesModal`), ouverte
  par « Supprimer » du menu de ligne (un employé) et par « Supprimer » de la barre de sélection
  (plusieurs) ; elle liste les noms (« Prénom Nom », cinq au plus puis « + N autres »), rappelle que
  le compte de connexion part avec la fiche et que ventes, locations et clients restent. Un employé :
  `DELETE /api/v1/employee/[id]` (204 ; 404, 403 rang supérieur, 409 sa propre fiche ou dernier
  Admin) ; plusieurs : `DELETE /api/v1/employees { ids }` (1 à 100, 200 + `{ success, fail }`, une
  raison par employé refusé). Le service refuse la demande entière sans les deux droits, puis traite
  les ids **un par un dans l'ordre** : le décompte « dernier Admin » voit ainsi les suppressions
  faites dans la même sélection. Une panne sur un employé (Better Auth, base) donne la raison
  générique « La suppression a échoué. » (l'erreur est journalisée), sans arrêter les suivants.
  Mutations `remove` / `removeMany` : la liste se recharge toujours, les fiches supprimées sont
  oubliées ; toast de réussite, d'erreur (avec les raisons, sans doublon) ou d'avertissement (échec
  partiel) ; la sélection se vide à la réussite. Pas le choix « Archiver le compte / Bloquer
  seulement » de la maquette (overlay `Z8pae`, 520 px) : le compte est toujours supprimé, bloquer
  c'est « Suspendre ».
  Restent : le changement de photo (fait depuis « Mon profil », cf. `profil.md`) et la
  restauration d'une fiche archivée. La photo est dans l'avatar du tableau (`PersonAvatar`, 02/11/2026).
  **Panneau de détail** (22/10/2026, maquette `RbeMX`, 360 px) : il s'ouvre au clic sur **l'avatar et
  le nom** d'une ligne (un bouton dans la cellule « Employé », pas la ligne entière : la case, le menu
  « ⋮ » et le reste de la ligne restent inertes), à droite du tableau à partir de `sm` (40 rem). **Désactivé en vue
  mobile** (sous `sm`, décidé le 22/10/2026 : pas de place à côté du tableau, et un panneau empilé
  au-dessus n'est pas agréable) : la requête `(min-width: 40rem)` est lue en JavaScript
  (`useMediaQuery`, `EMPLOYEE_PANEL_MEDIA` dans `use-employee-panel.ts`), pas seulement en CSS, pour que
  la page sache s'il faut rendre le panneau. Dans ce cas les lignes n'ont pas de bouton (l'avatar et le
  nom restent du texte, `onOpen` absent), et aucun panneau n'est rendu ni aucune fiche lue, même avec
  `?employee=` dans l'URL (qui reprend effet en élargissant l'écran, le panneau se ferme en le
  rétrécissant). L'employé affiché est dans l'URL, `?employee=<id>` (nuqs, `useEmployeePanel`) : un lien,
  un rechargement ou le bouton retour le rouvrent, et changer de page ou de filtre ne le ferme pas. La
  fiche se lit par `GET /api/v1/employee/[id]` (`useFetchEmployee`, clé `EMPLOYEES.detail(id)`, que
  « Modifier » invalide), avec la ligne de la liste en attendant. Contenu : portrait (la photo, centrée
  et recadrée pour remplir la zone, `object-cover object-center` ; le monogramme sans photo ou si elle
  ne se charge pas), nom « Prénom Nom », pastilles grade et genre, COORDONNÉES (téléphone et
  IBAN, chacun avec un bouton copier et un toast), COMPTE DE CONNEXION (identifiant, pastille
  Actif / Suspendu, rappel « le grade est le rôle du compte »), puis la section AFFECTATION. **Pas de pied d'actions** :
  « Modifier la fiche » et « Supprimer l'employé » en ont été **retirés le 11/11/2026** (à la demande) ; modifier et supprimer
  se font par le menu « ⋮ » de la ligne (mêmes fenêtres, mêmes droits). **Écartés par
  rapport à la maquette** : « Changer la photo » (la photo n'est pas encore envoyée par la page), le
  lien « Gérer dans Comptes » (la page n'existe pas) et la section SECTEURS (décision du 21/10/2026).
  La ligne affichée a un fond et un contour or, son nom passe en `lux-gold-soft` (`activeRowId` du
  `DataTable`, en CSS : la cellule ne dépend pas de l'employé affiché, sinon TanStack remonterait les
  cellules à chaque ouverture et le focus se perdrait). **Animation** (Motion) : le panneau entre et
  sort en changeant de **largeur** (384 px, 24 de marge comprise) avec un fondu,
  sous `AnimatePresence` ; le tableau, en `flex-1`, s'élargit et se rétrécit avec lui, image par image.
  Le contenu garde sa largeur pendant la transition (rogné, il ne reflue pas) ; sous « réduire les
  animations », la taille change d'un coup et seul le fondu reste. Une fois sorti, le panneau garde la
  dernière fiche et ne relit rien (une fiche supprimée ne passe pas en « introuvable » en se fermant).
  Largeur animée : le navigateur recalcule la mise en page à chaque image, acceptable pour 15 lignes ;
  si le tableau devient lourd, passer à `layout` de Motion. **Accessibilité** : le panneau est un
  `aside` nommé « Fiche de … » qui prend le focus à l'ouverture par l'utilisateur (pas pour un lien),
  Échap et la croix le ferment, le focus revient sur l'avatar. Vérifié dans Chrome (Playwright) sur la
  vraie page avec des données injectées : largeurs du tableau et du panneau, focus, aucune erreur
  console ; le tout tourne aussi en tests (`employee-detail-panel.test.tsx`).
- **Employé sans compte dans la maquette** : la maquette montre 3 employés « Sans compte » et un
  bloc « Créer aussi son compte » ; la règle du 21/10/2026 (compte systématique) les rend sans
  objet. À reporter dans la maquette ; le filtre « Sans compte » ne trouvera que des données
  anciennes.
- **Permissions doubles** : `create` exige aussi `account:create`, `delete` aussi `account:delete`
  (le compte est créé et supprimé avec la fiche). À relâcher si un rôle doit pouvoir gérer les
  fiches sans toucher aux comptes.
- **Mot de passe à la création** : accepté du client (maquette : généré dans le navigateur, montré
  avant l'envoi) ou généré par le serveur et rendu une seule fois. Rien n'impose lequel à l'UI.
- **`/api/auth/update-user`** (Better Auth) permet encore de changer `user.name` seul depuis le
  navigateur : sans effet sur l'affichage (la fiche fait foi), mais le miroir divergerait. À
  verrouiller si besoin (hook `databaseHooks.user.update`).
- **Suppression d'un compte depuis la page Comptes** (pas encore implémentée) : devra délier
  `userId` ET archiver la fiche, comme `EmployeesServicesImpl.delete` le fait déjà par l'employé.
- **Suppression de son propre compte** (« Mon profil › Préférences ») : le compte est supprimé
  de la base et la fiche est archivée (`deletedAt`, `userId` à null), en une transaction ;
  le dernier Admin en est empêché. La fiche garde son identité (cf. `profil.md`).
- **Anonymisation** : « archiver + anonymiser » est défini pour le compte ; la fiche, elle, est
  seulement supprimée en douce (identité, IBAN et téléphone restent). À trancher.
- **IBAN** : stocké en clair, non validé (format, clé de contrôle). « Mon profil » l'affiche à
  son titulaire seulement, en lecture seule : le rendre modifiable par l'employé reste à décider.
- **Secteurs** : catalogue à définir (liste fixe dans le code, comme les permissions ?).
- **Photo** : `updatePhoto` attend un média déjà envoyé (`POST /api/v1/upload/pictures?prefix=photos/employees`),
  puis `PATCH /api/v1/employee/[id]/photo`. **Qui peut** (02/11/2026) : soi-même sans permission
  (« Mon profil »), sinon `employee:update-photo` — que `employee:*` accorde aussi, déplié à la lecture — et un rang
  inférieur ; le rôle système sur tous. Le recadrage est **1:1** (`decisions/profil.md`). **Menu « ⋮ » d'une ligne**
  (**jamais en action groupée** ; aussi la pastille « Changer la photo » en haut à gauche du portrait du panneau de
  détail, comme celui des décorateurs, avec le même droit) : « Changer la photo », visible
  quand `abilities.canChangePhoto` (`employee:update-photo` / `employee:*` / rôle système), placée entre « Attribuer
  un grade » et « Modifier » (la suppression reste dernière) ; elle ouvre la même fenêtre que « Mon profil » sur la
  fiche de la ligne (`ChangeProfilePhotoModal`, titre « Changer la photo »). Elle n'est pas filtrée par rang côté
  interface (comme « Modifier ») : le service refuse (403) un rang supérieur ou égal. Un employé sans cette permission
  change la sienne depuis « Mon profil ». L'adresse signée à la lecture est
  faite (`photoUrl`), le panneau de détail l'affiche, ainsi que l'avatar du tableau et l'en-tête des fenêtres
  « Modifier la fiche » et « Attribuer un grade » (`PersonAvatar` / `AvatarModalHeader`, 02/11/2026) : la photo quand
  la fiche en a une, ses initiales sinon (ou si l'image ne charge pas, par exemple une adresse signée périmée).
- **Trombinoscope** : une fiche sans compte (donnée ancienne) n'a pas de grade ni de rang : à placer
  en fin de liste (jointure `employees` → `user` → `roles`, ouverte à gauche).
- Un compte sans fiche fait répondre « fiche introuvable » à « Mon profil » : possible seulement
  avec des données saisies à la main (la création d'un compte crée toujours sa fiche).
