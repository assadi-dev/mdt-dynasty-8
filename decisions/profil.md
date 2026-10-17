# Page « Mon profil »

En place (journal d'activité simulé) · 17/10/2026 · `app/(private)/profil/`, `features/employees/`, `features/audit/`, `features/accounts/`

## Décision

- Page `/profil` en trois onglets (`?onglet=informations|securite|activites`, état d'URL via
  nuqs) : Informations personnelles, Sécurité, Mes activités. Colonne de gauche commune
  (identité, coordonnées, déconnexion). Maquette : `maquette/decisions/bo-mon-profil.md`.
- **Données réelles** : fiche employé (prénom, nom, date de naissance, téléphone, IBAN :
  table `employees`, cf. `employes.md`), email, grade (= rôle du compte),
  ancienneté du compte, session courante (« dernière connexion »), date du dernier changement
  de mot de passe, changement d'email, changement de mot de passe.
- **Données simulées** (`mocks/`, rien en base) : uniquement le journal et les indicateurs
  d'activité, dans `features/audit/mocks/activities.ts`. Le mock garde la forme async du futur
  repository : seul l'appel dans `services.ts` changera.
- Mot de passe : changé depuis le navigateur par Better Auth (`authClient.changePassword`,
  limité à 5/min) avec `revokeOtherSessions: true` — les autres appareils sont déconnectés,
  la session courante reste ouverte.
- Email : changement **immédiat avec le mot de passe actuel**, sans lien de confirmation
  (l'app n'envoie pas d'email). Service `AccountsServicesImpl.changeEmail`.
- Jauge de mot de passe (`PasswordStrength`) **indicative** : teste longueur, majuscule,
  chiffre et caractère spécial, mais seule la longueur (8, `lib/password-policy.ts`) bloque.
  Sous 8 caractères elle ne dépasse pas « Faible ».
- Date de naissance : sélecteur de date shadcn (`DatePickerField`, facultatif, « Effacer la
  date »), comme à la création du premier Admin (cf. `premier-admin.md`).
- Champ mot de passe : `InputPassword` (`components/shared/Inputs/`), avec jauge en option
  (`showStrength`) ; utilisé ici et dans la création du premier Admin.

## Pourquoi

- Journal simulé : la feature `audit` n'a pas encore de table ; la décision est de simuler
  plutôt que d'anticiper un schéma. La fiche RH, d'abord simulée, est passée en base
  (`employes.md`).
- Pas de permission `*:update` pour sa propre fiche : `employee:update` vise la fiche des
  autres. Modifier son profil, son mot de passe ou voir son journal exige seulement une
  session (`requireUser`). Cohérent avec « chacun voit ses stats ».
- Mot de passe actuel redemandé pour l'email : une session volée ne suffit pas à
  s'approprier le login du compte.

## Règles

- Grade (= rôle du compte) et IBAN : lecture seule, « modifiables uniquement par un
  administrateur ».
- **Secteurs masqués** : les secteurs ne sont pas exploités dans cette version, la page
  « Mon profil » n'affiche pas de champ Secteurs. La table `employee_sectors` et
  `EmployeeProfile.sectors` restent en place pour quand ils serviront.
- Un seul bouton or plein par page : « Enregistrer » (Informations). Sécurité : boutons or
  contourés (`GOLD_OUTLINE_BUTTON`).
- Les libellés de date (« Aujourd'hui, 09:42 », « il y a 3 mois ») sont formatés **côté
  serveur** (`services/profile-view.ts`) et passés aux composants clients : un fuseau
  différent côté navigateur ferait diverger le rendu.
- Les requêtes du journal ont l'`id` du compte dans leur clé TanStack Query : le client de
  requêtes survit à une déconnexion sans rechargement.

## Où dans le code

- `app/(private)/profil/` : `page.tsx`, `components/` (`profile-card`, `profile-tabs`,
  `form/`, `activities/`), `hooks/`, `services/` (server actions, `submit.ts`, formats),
  `types/profile.ts` (schémas de formulaires), `tests/`.
- `features/accounts/` : `getMyAccount`, `changeEmail` (+ `verifyCurrentPassword`,
  `findPasswordChangedAt`, `existsByEmail`, `updateEmail`) ; `InvalidPasswordError` dans `lib/errors.ts`.
- `features/employees/` (fiche, repositories) et `features/audit/` (mocks) : DTO, validators,
  services, tests.
- `components/shared/Inputs/` : `input-password.tsx`, `password-strength.tsx`.
- `components/ui/` : `tabs.tsx`, `select.tsx` (shadcn).

## Écarts avec la maquette

- **Pas de carte « Sécurité du compte »** (jauge 2/3) : elle montrait « mot de passe à
  renouveler dans 12 j » et « e-mail vérifié », alors que le changement de mot de passe
  forcé est une règle supprimée et que les emails ne sont pas vérifiés (aucun envoi).
- **Pas de bouton appareil photo** sur l'avatar : l'upload de photo relève de la feature
  `employees` (S3, recadrage 3:4), pas encore faite. L'avatar affiche les initiales.
- Carte email : pas de badge « Vérifiée » ni de lien de confirmation (voir plus haut).
- **« Poste » renommé « Grade »** (champ verrouillé du formulaire), pour parler comme le reste
  de l'app : le grade d'un employé est son rôle.
- **Matricule remplacé par l'IBAN** (tuile de la colonne de gauche et champ verrouillé), la
  fiche n'ayant pas de matricule. L'IBAN s'affiche collé et en majuscules (espaces ignorés), sans groupes.
- Onglet Activités : pas de pastille de compteur sur l'onglet.
- Date de naissance facultative, signalée dans son libellé plutôt que par un astérisque.

## Points ouverts

- **Journal d'audit** : changer son mot de passe ou son email n'écrit rien (la feature
  `audit` n'écrit pas encore). À brancher avec le reste des actions sensibles.
- **Limite de requêtes de `changeEmail`** : la vérification du mot de passe actuel passe par
  `auth.api.verifyPassword`, appel serveur direct hors de la limite 5/min des routes HTTP
  de Better Auth. Une session volée pourrait tenter des mots de passe en rafale ; à limiter
  (compteur en base) avant la mise en production.
- Le formulaire de connexion utilise encore `InputField type="password"` : à passer sur
  `InputPassword` pour homogénéiser.
