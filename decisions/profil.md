# Page « Mon profil »

En place (journal d'activité réel depuis le 22/11/2026) · 17/10/2026 · `app/(private)/profil/`, `features/employees/`, `features/audit/`, `features/accounts/`

## Décision

- Page `/profil` en quatre onglets (`?view=informations|securite|activites|preferences`, état
  d'URL via nuqs) : Informations personnelles, Sécurité, Mes activités, Préférences. Colonne
  de gauche commune (identité, coordonnées, déconnexion). Maquette :
  `maquette/decisions/bo-mon-profil.md` (l'onglet Préférences n'y figure pas).
  Le paramètre s'appelait `onglet` : renommé `view` le 18/10/2026, comme sur la fiche client (les
  anciens liens `?onglet=…` ouvrent l'onglet par défaut).
- **Onglet Préférences** (quatre cartes : Apparence, Installer le MDT, Appareils connectés, Supprimer mon compte, toujours en dernier) :
  - **Apparence** : sélecteur de thème Système / Clair / Sombre, géré par `next-themes`
    (`useTheme`) et gardé **dans le navigateur** : un choix par appareil, rien en base.
  - **Installer le MDT** (03/11/2026) : ajoute l'app à l'appareil (PWA). Le bouton « Installer » ouvre la fenêtre
    d'installation du navigateur (`beforeinstallprompt`). Cet évènement n'est envoyé **qu'une fois, au chargement** :
    l'écouteur vit donc dans `InstallAppProvider` (`components/shared/Pwa/`, monté dans `components/providers.tsx`),
    pas dans la page, qui le manquerait si l'on y arrive par un lien du menu ; la carte lit son état par
    `useInstallApp()`. Cinq états (`InstallStatus`) : `available` (bouton actif), `unavailable` (bouton désactivé et
    pourquoi : Firefox, Safari sur Mac, refus déjà donné), `installed` (constat, plus de bouton : mode d'affichage
    `standalone`, `minimal-ui` ou `window-controls-overlay`, ou `navigator.standalone` sur iOS ; **pas** `fullscreen`,
    que F11 déclenche aussi), `ios` (iPhone / iPad : pas de bouton possible, les trois étapes de Safari) et
    `checking` (rendu serveur, via `useSyncExternalStore`). Refus dans la fenêtre du navigateur : toast neutre
    (« Rechargez la page pour la proposer de nouveau »), l'évènement ne sert qu'une fois. L'installation (par le
    bouton ou par le menu du navigateur : évènement `appinstalled`) affiche un toast de réussite. Textes dans
    `constants/install-app.ts`. Sans service worker : Chrome ne l'exige plus pour l'installation.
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
- **Journal et indicateurs d'activité réels** (22/11/2026) : l'onglet « Mes activités » lit le journal d'audit
  (`AuditServicesImpl.listMyActivities` / `getMyActivitySummary`, permission `audit-log:read`, bornés à la fiche de la
  session) ; le mock `features/audit/mocks/activities.ts` est supprimé. Le fil (par jour, médaillons, montants) est le
  composant partagé `AuditLogFeed` (`components/shared/AuditLog/`), réutilisé par la page admin ; l'onglet n'existe pas
  sans `audit-log:read`. Cf. `historique-des-actions.md`.
- Mot de passe : changé depuis le navigateur par Better Auth (`authClient.changePassword`,
  limité à 5/min) avec `revokeOtherSessions: true` — les autres appareils sont déconnectés,
  la session courante reste ouverte.
- **Photo de profil** (02/11/2026) : un bouton appareil photo sur le médaillon de la carte (`ProfileAvatar`) ouvre
  la fenêtre « Changer ma photo », modelée sur « Changer la photo » des décorateurs (cf. `decorateurs.md`) mais en
  **carré 1:1** (`usePhotoCropper({ aspectRatio: SQUARE_ASPECT_RATIO })`, pastille « Carré 1:1 », JPEG de 1200 × 1200
  au plus) : dépôt ou collage, recadrage, « Enregistrer la photo », « Retirer la photo ». Le fichier part dans
  **`S3_STORAGE_PREFIXES.employeesPictures`** (`photos/employees/{ms}.jpg`, `uploadProfilePhotoApi`), puis
  `PATCH /api/v1/employee/[id]/photo { photoId | null }` (`updateProfilePhotoApi`) le rattache à la fiche. **Qui peut** (`EmployeesServicesImpl.updatePhoto`,
  02/11/2026) : l'employé change **sa propre** photo **sans aucune permission** (c'est ce bouton) ; tout autre employé
  exige **`employee:update-photo`** (que `employee:*` accorde aussi, déplié à la lecture du rôle) **et un rang
  inférieur** (403 sinon) ; le **rôle système** a tout le catalogue et gère tous les rangs. Le même service sert le
  menu « ⋮ » de la page Employés (cf. `employes.md`). La carte lit
  l'adresse stable par `EmployeesServicesImpl.getMyPhotoUrl` (une lecture, `null` sans photo) et affiche la photo en
  rond, les initiales à défaut. À la réussite : toast, `router.refresh()` et rechargement des listes d'Employés et du
  trombinoscope. Le bouton est sombre à icône or (un seul bouton or plein par page) et disparaît sans fiche.
  L'ancienne photo est supprimée de S3 et de `medias`.
- **Photo dans le shell** (02/11/2026) : la carte de la sidebar et l'avatar mobile (`UserMenu`) affichent la photo
  de l'employé, **ses initiales en repli** (sans photo, pendant le chargement, ou si l'image échoue : `Avatar` de
  Base UI). Le layout `(private)` la lit sur la **fiche** : `EmployeesServicesImpl.getMyPhotoUrl` teste si le
  `photoId` est renseigné (et son média présent) et rend l'adresse **stable** du fichier (`toMediaUrl(key)`,
  `/api/v1/media?key=…`, servie sous session), sinon `null` ; `ShellUser.photoUrl` la porte. Une adresse stable plutôt
  que signée : une signature expire en une heure, et le shell reste affiché tant que la page est ouverte. La carte de
  « Mon profil » utilise la même méthode. Un compte suspendu ou archivé (`currentUser` nul) n'a pas de photo lue.
  Le changement de photo recharge la page (`router.refresh()`), donc le layout relit la fiche.
  Même règle (photo si disponible, initiales sinon, cadre or) sur les listes Employés et Comptes : composant partagé
  `PersonAvatar` (`components/shared/Avatars/`), qui sert aussi au `UserMenu`.
- **`user.image` n'est pas utilisé** (décidé le 02/11/2026, après un essai de synchronisation) : la colonne de la table
  `user` reste `null`, `updatePhoto` n'écrit que la fiche (`employees.photoId`), jamais `user` ni la session — c'est
  verrouillé par un test. Là où `user.name` suit la fiche (`syncMyAccountName`), la photo, elle, se lit toujours sur la
  fiche : une seule source, aucune écriture double sans transaction. Conséquence : un Admin qui change la photo d'un
  autre la voit apparaître dans le shell de cet autre à son prochain chargement.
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
- **Bouton appareil photo sur l'avatar** (la maquette le montrait ; ajouté le 02/11/2026) : sombre à icône or, pas
  or plein. La photo est **carrée 1:1** et non en portrait 3:4 comme celle des décorateurs : la carte l'affiche en
  rond. Le trombinoscope et le panneau Employés l'affichent en portrait avec `object-cover` : un carré y est
  recadré au centre.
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
- **Onglet « MCP » et carte « Jeton MCP »** (24/11/2026) : un cinquième onglet, le dernier (`?view=mcp`). Depuis le 27/11/2026, il demande
  **`mcp:read`** (par défaut, le seul rôle système) : sans elle, l'onglet n'existe pas et un lien `?view=mcp` ouvre l'onglet par défaut. La carte avait d'abord été posée dans Préférences ; déplacée dans son onglet le jour même. L'employé
  y génère un jeton d'accès MCP à son nom (1 h à 12 mois, ou « Jamais » = 10 ans), montré une seule fois — cf. `serveur-mcp.md`, « Jeton personnel ».
  Le panneau n'est **pas** `keepMounted` : le jeton disparaît de l'écran dès qu'on quitte l'onglet (testé). Préférences retrouve ses quatre cartes.
  Pas de trame dans la maquette : dessinée avec `SectionCard`, le sélecteur de la carte Apparence et le bouton or contouré de l'onglet Sécurité.
  La carte occupe **toute la largeur** de l'onglet et affiche en tête l'**adresse du serveur MCP**, avec un bouton « Copier l'adresse » (`mcpUrl`, lue côté
  serveur par `page.tsx` : `McpServicesImpl.endpointUrl()`, cf. `serveur-mcp.md`).
