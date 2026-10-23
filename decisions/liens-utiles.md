# Liens utiles

Serveur et routes API en place, page à faire · 23/10/2026 · `features/links/`, table `bookmarks`
(`database/drizzle/schemas/bookmarks.ts`, migration `0015_bookmarks`), `app/api/v1/(links)/` ·
trame : `maquette/decisions/bo-liens-utiles.md`

## Décision

- Une page **« Liens utiles »** dans la sidebar du back-office, juste après « Tableau de bord ». Chacun y
  enregistre les liens dont il se sert, et la direction peut rendre des liens **publics** (procédures,
  sites externes).
- **Une liste unique, à plat** (pas d'onglets) : d'abord les liens publics, que tout le monde voit sans
  rien faire (les « liens par défaut »), puis les liens personnels de l'utilisateur. Personne ne voit les
  liens personnels d'un autre.
- **Ajouter un lien** : une modale à trois champs, Titre (obligatoire), Description (facultative, 50
  caractères au plus), Lien (obligatoire). La direction a en plus un **switch « Public »**, affiché selon la
  permission.
- **Adresses** : un lien commence par `https://` ou `http://`, avec un nom de domaine (pas d'adresse IP,
  pas de `localhost`, pas de réseau privé `.local`, `.internal`…).
- **« Ouvrir » mène au navigateur intégré** (`/liens-utiles/[id]`) : la page du lien dans une `iframe` qui
  occupe toute la place disponible, avec Précédent, Suivant, Recharger, l'adresse **en lecture seule**
  (décidé le 23/10/2026, d'abord prévue modifiable) et « Nouvel onglet », dont l'infobulle dit « S'ouvre
  dans un nouvel onglet de votre navigateur ».
- **Précédent / Suivant suivent l'historique du site affiché** (les clics faits dans la page), pas une
  liste tenue par l'app.
- **Le navigateur intégré n'ouvre que `https://`** : une adresse `http://` affiche un message d'erreur à la
  place de la page (frame `CjTnL`), avec « Ouvrir dans un nouvel onglet ».
- **Permissions** : `link:read|create|update|delete|publish`. L'Employé (seed) reçoit `read`, `create`,
  `update` et `delete` : il gère ses liens personnels. Un lien public (le publier, le modifier, le
  supprimer, changer sa visibilité) exige **en plus** `link:publish`, et toute personne qui l'a gère tous
  les liens publics.
- **Table `bookmarks`** (demande du 23/10/2026), la feature et la ressource RBAC gardent le nom `links` /
  `link`.
- **Un lien appartient à la fiche employé de son auteur** (`bookmarks.employeeId`), pas à son compte
  (demande du 23/10/2026) : un compte peut disparaître, la fiche est archivée et ses liens publics restent.
  `CurrentUser.employeeId` (fiche non supprimée du compte, `null` sans fiche) vient de
  `AccountsServicesImpl.getCurrentUser`. Un compte sans fiche ne voit que les liens publics et ne peut pas
  ajouter de lien.

## Pourquoi

- Le nom « Liens utiles » convient aux deux sortes de liens : « Favoris » ou « Signets » font penser à des
  liens personnels, « Ressources » à de la documentation.
- Un lien public appartient à la direction, pas à son auteur : s'il quitte l'agence, un autre membre de
  la direction peut encore le retirer.

## Limites du navigateur intégré

Le navigateur protège les sites affichés dans une autre page ; ces limites ne se contournent pas sans
proxy :

- **Un site peut refuser d'être affiché** (`X-Frame-Options`, `Content-Security-Policy: frame-ancestors` :
  Discord, Google…). L'`iframe` ne le dit pas de façon fiable : `GET /api/v1/link/[id]/frame` lit ces
  en-têtes côté serveur et rend `embeddable`, `refused`, `insecure` (`http://`) ou `unreachable` (le serveur
  ne joint pas la page ; le navigateur essaie quand même).
- **L'adresse affichée reste celle du lien** : une page d'un autre domaine ne laisse pas lire la sienne.
- **Précédent / Suivant** : l'app ne sait pas lire l'historique d'une page d'un autre domaine ; elle compte
  les chargements de l'`iframe` pour griser les boutons, ce qui ne voit pas les navigations internes d'une
  application monopage.
- Sécurité : la vérification suit les redirections à la main et refuse toute étape hors d'une adresse
  publique (le serveur ne doit pas servir à interroger un service interne) ; délai de 5 s, 5 redirections
  au plus, corps de page jamais lu. L'`iframe` aura un `sandbox` sans `allow-top-navigation` et
  `referrerpolicy="no-referrer"`.

## Où dans le code

- `database/drizzle/schemas/bookmarks.ts` : `bookmarks` (`employeeId` → `employees`, `set null`), index sur
  `employee_id` et `is_public`.
- `features/links/` : `dto/schema.ts` (`LinkSchema`, `createLinkSchema`, `updateLinkSchema`,
  `listLinksSchema`, `isPublicWebUrl`, `LINK_FRAME_STATUSES`), `repositories/read.ts` (`visibleTo`,
  `findPage` avec les liens publics d'abord, `findFramePolicy`), `services.ts` (`requirePublish`,
  `frameStatusFactory`).
- `features/roles/entities/permissions.ts` (`link`), `features/roles/services.ts` (droits de l'Employé).
- `app/api/v1/(links)/` : `links`, `link`, `link/[id]`, `link/[id]/frame`.
- Tests : `features/links/tests/`, `app/api/v1/(links)/tests/`.

## Points ouverts

- **Base existante** : `seedDefaults` ne touche pas un rôle qui existe déjà. Patron et Employé déjà créés
  n'ont donc pas les droits `link:*` (l'Admin les a d'office) ; à leur donner à la main en attendant la
  page Rôles.
- Pages à faire : `/liens-utiles` (cartes, modale) et `/liens-utiles/[id]` (navigateur intégré).
