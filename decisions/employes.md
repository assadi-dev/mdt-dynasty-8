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
  sans fuseau), `phone`, `iban`, `matricule`, `photoId`, `...timestamps` (suppression douce).
  Seuls prénom, nom et matricule sont obligatoires : le premier Admin est créé avec un nom
  complet seulement, le reste se complète ensuite.
- **Secteurs** : plusieurs par employé, table `employee_sectors` (`employeeId`, `sector`,
  clé primaire composée). Libellé libre pour l'instant : le catalogue n'est pas défini.
- **Photo** : un fichier de la table unique `medias` (cf. `medias.md`), liée par
  `employees.photoId` → `medias.id` (FK `set null`). Pas encore branchée à l'upload.
- **Matricule** : `D8-0001`, attribué par la base à l'insertion (séquence
  `employee_matricule_seq` dans la valeur par défaut). Unique, jamais réutilisé.
- `user.name` n'est plus que la valeur initiale exigée par Better Auth : le **nom affiché**
  est celui de la fiche (`AccountsServicesImpl.getCurrentUser`).

## Pourquoi

- Une fiche RH existe indépendamment de l'accès à l'application (employé sans compte), et un
  compte sans fiche n'aurait ni identité ni matricule.
- Le grade n'est pas dupliqué sur la fiche : une seule source de vérité (`user.roleId`), pas
  de changement du RBAC ni de l'auth.
- Séquence plutôt que « dernier + 1 » dans le code : pas de course entre deux créations.

## Règles

- Création d'un compte = création de sa fiche (`createWithPassword` crée les deux). Better
  Auth et Drizzle n'ont pas de transaction commune : si la fiche échoue, le compte est supprimé.
- `accounts` lit la fiche par jointure directe sur la table (`findEmployeeByUserId`), jamais
  via `EmployeesServicesImpl` : `employees` dépend déjà d'`accounts` (`requireUser`).
- Se modifier soi-même (prénom, nom, date de naissance, téléphone) ne demande qu'une session ;
  matricule, grade et secteurs sont réservés à un administrateur.
- Les lectures filtrent `deletedAt` ; `employees_user_id_unique` laisse plusieurs fiches déliées.

## Où dans le code

- `database/drizzle/schemas/employees.ts` ; `database/drizzle/schemas/medias.ts` ; migration `0002_employees_medias.sql` (additive).
- `database/drizzle/backfill-employees.ts` : `pnpm db:backfill-employees`.
- `features/employees/` (`dto`, `entities`, `repositories`, `services.ts`) :
  `getMyProfile`, `updateMyProfile`.
- `features/accounts/` : `findEmployeeByUserId`, `createWithPassword` (compte + fiche).
- `lib/full-name.ts` : `splitFullName` / `joinFullName` (nom complet ↔ prénom + nom).

## Mise en route d'une base existante

1. `pnpm db:migrate` : ajoute les tables, ne modifie aucune table existante.
2. `pnpm db:backfill-employees` : crée la fiche des comptes actifs qui n'en ont pas (le plus
   ancien prend `D8-0001`). Idempotent. Sans cette étape, « Mon profil » répond « fiche
   introuvable ».

## Points ouverts

- **Suppression d'un compte** (pas encore implémentée) : délier `userId` ET supprimer la fiche
  en douce, dans la même opération du service.
- **Anonymisation** : « archiver + anonymiser » est défini pour le compte ; la fiche, elle, est
  seulement supprimée en douce (identité, IBAN et téléphone restent). À trancher.
- **IBAN** : stocké en clair, non validé, non exposé (« Mon profil » ne le montre pas).
- **Secteurs** : catalogue à définir (liste fixe dans le code, comme les permissions ?).
- **Photo** : upload S3 (feature `storage`, qui crée la ligne `medias`) et permission `employee:update-photo` pour sa
  propre photo.
- **Trombinoscope** : un employé sans compte n'a pas de grade ni de rang : à placer en fin de
  liste (jointure `employees` → `user` → `roles`, ouverte à gauche).
- Prénom et nom du premier Admin : découpés d'un « nom complet » ; à demander séparément
  dans `/creer-admin` si le découpage gêne.
