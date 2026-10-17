# Employés (fiche RH)

Modèle et repositories en place, pages Employés à faire · 17/10/2026 · `features/employees/`, `database/drizzle/schemas/employees.ts`

## Décision

- **Employé** = fiche RH (table `employees`). **Compte** = son login (table `user`, Better Auth).
  Un employé peut exister **sans compte** ; un compte est **toujours** rattaché à un employé.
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
- **Photo** : un fichier de la table unique `medias` (cf. `medias.md`), liée par
  `employees.photoId` → `medias.id` (FK `set null`). Pas encore branchée à l'upload.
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

## Où dans le code

- `database/drizzle/schemas/employees.ts` ; `database/drizzle/schemas/medias.ts` ; migrations `0002_employees_medias.sql` (tables), `0003_drop_matricule.sql`, `0004_gender_required.sql`.
- `features/employees/` (`dto`, `entities`, `repositories`, `services.ts`) :
  `getMyProfile`, `updateMyProfile`.
- `features/accounts/` : `findEmployeeByUserId`, `createWithPassword` (compte + fiche).
- `lib/full-name.ts` : `splitFullName` / `joinFullName` (nom complet ↔ prénom + nom).

## Mise en route d'une base

`pnpm db:migrate`, puis création du premier Admin (page `/creer-admin` ou seed) : son compte et
sa fiche naissent ensemble. Il n'y a pas de reprise de comptes sans fiche : le script
`db:backfill-employees` a été retiré, car il aurait dû inventer un genre (obligatoire) ; un
compte antérieur aux fiches se recrée ou se complète à la main en base.

## Points ouverts

- **Modification de la fiche d'un autre employé** (pages Employés, `employee:update`) : devra
  aussi synchroniser le nom de son compte lié, avec une méthode d'`accounts` qui prend un
  `userId` et vérifie la permission (celle d'aujourd'hui ne vise que soi).
- **`/api/auth/update-user`** (Better Auth) permet encore de changer `user.name` seul depuis le
  navigateur : sans effet sur l'affichage (la fiche fait foi), mais le miroir divergerait. À
  verrouiller si besoin (hook `databaseHooks.user.update`).
- **Suppression d'un compte** (pas encore implémentée) : délier `userId` ET supprimer la fiche
  en douce, dans la même opération du service.
- **Suppression de son propre compte** (« Mon profil › Préférences ») : le compte est supprimé
  de la base et la fiche est archivée (`deletedAt`, `userId` à null), en une transaction ;
  le dernier Admin en est empêché. La fiche garde son identité (cf. `profil.md`).
- **Anonymisation** : « archiver + anonymiser » est défini pour le compte ; la fiche, elle, est
  seulement supprimée en douce (identité, IBAN et téléphone restent). À trancher.
- **IBAN** : stocké en clair, non validé (format, clé de contrôle). « Mon profil » l'affiche à
  son titulaire seulement, en lecture seule : le rendre modifiable par l'employé reste à décider.
- **Secteurs** : catalogue à définir (liste fixe dans le code, comme les permissions ?).
- **Photo** : upload S3 (feature `storage`, qui crée la ligne `medias`) et permission `employee:update-photo` pour sa
  propre photo.
- **Trombinoscope** : un employé sans compte n'a pas de grade ni de rang : à placer en fin de
  liste (jointure `employees` → `user` → `roles`, ouverte à gauche).
- Un compte sans fiche fait répondre « fiche introuvable » à « Mon profil » : possible seulement
  avec des données saisies à la main (la création d'un compte crée toujours sa fiche).
