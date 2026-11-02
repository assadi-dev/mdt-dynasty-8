# Page « Mon profil »

En place (journal d'activité simulé) · 17/10/2026 · `app/(private)/profil/`, `features/employees/`, `features/audit/`, `features/accounts/`

## Décision

- Page `/profil` en quatre onglets (`?view=informations|securite|activites|preferences`, état
  d'URL via nuqs) : Informations personnelles, Sécurité, Mes activités, Préférences. Colonne
  de gauche commune (identité, coordonnées, déconnexion). Maquette :
  `maquette/decisions/bo-mon-profil.md` (l'onglet Préférences n'y figure pas).
  Le paramètre s'appelait `onglet` : renommé `view` le 18/10/2026, comme sur la fiche client (les
  anciens liens `?onglet=…` ouvrent l'onglet par défaut).
- **Onglet Préférences** (trois cartes) :
  - **Apparence** : sélecteur de thème Système / Clair / Sombre, géré par `next-themes`
    (`useTheme`) et gardé **dans le navigateur** : un choix par appareil, rien en base.
  - **Appareils connectés** : « Se déconnecter de tous les appareils ». Service
    `AccountsServicesImpl.signOutEverywhere` → `auth.api.revokeSessions` (toutes les sessions
    en base, celle-ci comprise) puis `auth.api.signOut` pour retirer le cookie de ce
    navigateur ; retour à `/connexion`. Pas de confirmation (on se reconnecte aussitôt).
  - **Supprimer mon compte** : fenêtre de confirmation (`AlertDialog`) qui redemande le mot de
    passe actuel. `AccountsServicesImpl.deleteMyAccount` : **le compte est supprimé de la
    base** (`user` ; `session` et `account` suivent par cascade) et **la fiche employé est
    archivée** (`employees.deletedAt`, `userId` repasse à null) dans une seule transaction.
    **Le dernier Admin ne peut pas supprimer son compte** (`Conflict`) : règle vérifiée avant
    le mot de passe, et rappelée dans la carte aux seuls Admins.
- **Animations d'apparition** (`components/shared/Motion/reveal.tsx`, Motion) : `Reveal`
  lance une cascade, `RevealItem` s'y accroche. La carte du profil glisse depuis la gauche
  puis ses blocs la suivent (médaillon, tuiles, déconnexion) ; la barre d'onglets descend ;
  chaque panneau rejoue sa cascade quand on l'ouvre (`show`), sans être démonté, donc la
  saisie en cours survit. Sous `prefers-reduced-motion` il ne reste que le fondu.
- **Données réelles** : fiche employé (prénom, nom, date de naissance, téléphone, IBAN :
  table `employees`, cf. `employes.md`), email, grade (= rôle du compte),
  ancienneté du compte, session courante (« dernière connexion »), date du dernier changement
  de mot de passe, changement d'email, changement de mot de passe.
- **Données simulées** (`mocks/`, rien en base) : uniquement le journal et les indicateurs
  d'activité, dans `features/audit/mocks/activities.ts`. Le mock garde la forme async du futur
  repository : seul l'appel dans `services.ts` changera.
- Mot de passe : **le mot de passe actuel n'est plus demandé** (décidé le 02/11/2026, moins
  de friction : la session suffit). Le formulaire n'a que « Nouveau mot de passe » (avec la
  jauge) et sa confirmation. Server action `changePasswordAction` →
  `AccountsServicesImpl.changeMyPassword({ newPassword })` (`requireUser`, 8 caractères
  minimum) → `AccountsWriteRepositoriesImpl.updatePassword` : même hachage que la connexion
  (adapter interne de Better Auth), puis `auth.api.revokeOtherSessions` — les autres appareils
  sont déconnectés, la session courante reste ouverte. L'endpoint `/change-password` de Better
  Auth n'est plus appelé (il exige le mot de passe actuel). Le service ne lit jamais
  `verifyCurrentPassword`.
- **« Le nouveau mot de passe doit différer de l'actuel » est supprimée** : sans mot de passe
  actuel, la seule façon de la tenir serait de comparer le nouveau au mot de passe en base, ce
  qui ferait de la route un oracle (une session volée testerait des mots de passe sans limite).
  Rien d'utile n'est perdu : redéfinir le même mot de passe est sans effet.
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

- **Suppression = suppression réelle du compte, fiche archivée** : c'est le choix du produit
  pour la suppression de son propre compte. Elle diffère de « archiver + anonymiser » (action
  d'un administrateur sur un autre compte, pas encore faite) : ici le login disparaît tout de
  suite, et la fiche garde son identité pour l'historique de l'agence.

- Journal simulé : la feature `audit` n'a pas encore de table ; la décision est de simuler
  plutôt que d'anticiper un schéma. La fiche RH, d'abord simulée, est passée en base
  (`employes.md`).
- Pas de permission `*:update` pour sa propre fiche : `employee:update` vise la fiche des
  autres. Modifier son profil, son mot de passe ou voir son journal exige seulement une
  session (`requireUser`). Cohérent avec « chacun voit ses stats ».
- Mot de passe actuel redemandé pour l'email : une session volée ne suffit pas à
  s'approprier le login du compte.
- **Contrepartie assumée du changement de mot de passe sans l'actuel** : une session ouverte
  (poste laissé déverrouillé, cookie volé) suffit à changer le mot de passe, et la coupure des
  autres appareils enferme alors le vrai titulaire dehors. Le mot de passe actuel reste exigé
  pour **changer l'email** et **supprimer son compte** ; l'admin dispose de « Mot de passe
  généré » et de « Déconnecter » (page Comptes) pour reprendre la main.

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
  `findPasswordChangedAt`, `existsByEmail`, `updateEmail`), `changeMyPassword` (+ `updatePassword`,
  `changeMyPasswordSchema`) ; `InvalidPasswordError` dans `lib/errors.ts`.
- `features/employees/` (fiche, repositories) et `features/audit/` (mocks) : DTO, validators,
  services, tests.
- `components/shared/Inputs/` : `input-password.tsx`, `password-strength.tsx`.
- `components/shared/Motion/` : `reveal.tsx` (`Reveal`, `RevealItem`).
- `components/ui/` : `tabs.tsx`, `select.tsx`, `alert-dialog.tsx` (shadcn).
- Préférences : `components/preferences/` (`theme-card`, `sessions-card`,
  `delete-account-card`), `components/modal/delete-account-modal.tsx`, hooks
  `use-theme-preference`, `use-sign-out-everywhere`, `use-delete-account-form` ;
  `features/accounts/` : `signOutEverywhere`, `deleteMyAccount`, `deleteMyAccountSchema`,
  dépôts `revokeAllSessions` / `deleteAccount`.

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
- **Pas de champ « Mot de passe actuel »** dans la carte Mot de passe (onglet Sécurité) : la maquette
  le montre encore (`maquette/decisions/bo-mon-profil.md`), le code ne l'a plus depuis le 02/11/2026.
  La maquette est à mettre à jour.
- Onglet Activités : pas de pastille de compteur sur l'onglet.
- Date de naissance facultative, signalée dans son libellé plutôt que par un astérisque.

## Points ouverts

- **Journal d'audit** : changer son mot de passe ou son email n'écrit rien (la feature
  `audit` n'écrit pas encore). À brancher avec le reste des actions sensibles.
- **Limite de requêtes de `changeEmail`** : la vérification du mot de passe actuel passe par
  `auth.api.verifyPassword`, appel serveur direct hors de la limite 5/min des routes HTTP
  de Better Auth. Une session volée pourrait tenter des mots de passe en rafale ; à limiter
  (compteur en base) avant la mise en production.
- **Thème sans effet visible dans le back-office** : le shell du back-office pose `theme-lux`
  (palette sombre uniquement, cf. `app/globals.css`). Le sélecteur change bien la classe
  `light` / `dark` de `<html>` (et la mémorise), mais « Clair » ne rend rien de clair tant que
  le thème clair du back-office n'est pas défini (maquette + variables). À trancher avec le
  design.
- **Suppression du compte : limite de requêtes** : comme `changeEmail`, le mot de passe est
  vérifié par `auth.api.verifyPassword`, hors de la limite 5/min des routes HTTP.
- **Suppression du compte : fiche non anonymisée** : la fiche archivée garde nom, téléphone et
  IBAN (cf. `employes.md`, « Anonymisation »).
- **Journal d'audit** : ni « déconnexion de tous les appareils » ni suppression du compte
  n'écrivent dans le journal tant que la feature `audit` n'écrit pas.
- Le formulaire de connexion utilise encore `InputField type="password"` : à passer sur
  `InputPassword` pour homogénéiser.
