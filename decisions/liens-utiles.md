# Liens utiles

Serveur, routes API et pages en place · 23/10/2026 · `features/links/`, table `bookmarks`
(`database/drizzle/schemas/bookmarks.ts`, migration `0015_bookmarks`, **pas encore appliquée à la base de
dev : `pnpm db:migrate`**), `app/api/v1/(links)/`, `app/(private)/liens-utiles/`, `constants/link.ts` ·
trame : `maquette/decisions/bo-liens-utiles.md`

## Décision

- Une page **« Liens utiles »** dans la sidebar du back-office, juste après « Tableau de bord ». Chacun y
  enregistre les liens dont il se sert, et la direction peut rendre des liens **publics** (procédures,
  sites externes).
- **Une liste unique, à plat** (pas d'onglets) : d'abord les liens publics, que tout le monde voit sans
  rien faire (les « liens par défaut »), puis les liens personnels de l'utilisateur. Personne ne voit les
  liens personnels d'un autre.
- **Filtre par type** : un menu « Tous / Agence / Personnel » dans la barre d'outils, dans l'URL
  (`?isPublic=true|false`, absent = tous) ; côté API, le filtre `isPublic` de la liste.
- **Sélection multiple** (demande du 23/10/2026, élargie le même jour) : « Sélectionner » (visible avec
  `link:delete`) passe les cartes en cases à cocher, « Tout sélectionner » coche **ce que l'on peut supprimer
  ainsi dans la page affichée**, et la barre flottante propose « Supprimer la sélection » (confirmation, une
  seule fenêtre). Ce qui se coche (`canSelectLink`, côté page ; `deleteScopeFactory`, côté service) :
  - **ses liens personnels**, toujours ;
  - **un lien de l'agence dont on est l'auteur**, avec `link:publish` (un auteur qui a perdu ce droit ne
    peut plus le supprimer, comme pour la suppression unitaire) ;
  - **tous les liens de l'agence pour un rôle de type `system` (Admin)**, avec `link:publish` (il l'a
    d'office), qu'il en soit l'auteur ou non.
  Les autres liens de l'agence (ceux d'un autre auteur, pour un Patron par exemple) restent affichés,
  atténués, sans case : il les supprime un par un, depuis le menu de leur carte. Côté API,
  `DELETE /api/v1/links { ids }` rend `{ success, fail }` : un lien hors de cette portée glissé dans la
  liste n'est jamais supprimé (il est en `fail`, « Un lien de l'agence ne se supprime avec la sélection
  que par son auteur ou un Admin. »). La requête SQL elle-même ne touche que ce que la portée permet
  (`LinksDeleteScope` : `employeeId`, `ownPublic`, `anyPublic`), même si le service se trompait. La
  confirmation signale les liens de l'agence de la sélection (étiquette « Agence », « disparaissent aussi de
  la liste de toute l'équipe »).
- **`isMine`** : chaque lien porte un booléen « c'est le mien » (la fiche de l'utilisateur en est l'auteur).
  L'auteur lui-même n'est jamais envoyé au navigateur : la page n'a besoin que de savoir quoi cocher.
  `LinkAbilities.isSystem` (rôle `system`) vient du serveur, comme `canPublish`.
- **Ordre** : liens publics d'abord, puis par titre de A à Z dans chaque groupe (choix de la page, l'API
  accepte aussi `createdAt` et `updatedAt`) ; 15 liens par page (15, 30 ou 60), le pied de liste n'apparaît
  qu'au-delà d'une page.
- **Ajouter un lien** : une modale à trois champs, Titre (obligatoire), Description (facultative, 50
  caractères au plus), Lien (obligatoire). La direction a en plus un **switch « Public »**, affiché selon la
  permission.
- **Adresses** : un lien est soit une **adresse web** (`https://` ou `http://`, avec un nom de domaine : pas
  d'adresse IP, pas de `localhost`, pas de réseau privé `.local`, `.internal`…), soit une **page de
  l'application** (demande du 23/10/2026) : un chemin comme `/properties?category=Appartement&order=desc&limit=25`.
  Un chemin s'ouvre **directement dans l'application** (même onglet, query et ancre comprises), **sans
  navigateur intégré** et **sans vérifier que la route existe** (une page peut naître après le lien ; Next
  répond 404 à un chemin inconnu). Ce qui reste refusé, parce que cela sortirait de l'application ou n'est
  pas une page : `//hote` et `/\hote` (lus comme un autre site), l'antislash et les caractères de contrôle,
  et `/api…` (`isInternalPath`, `features/links/dto/schema.ts`). Les droits de la page visée restent ceux de
  cette page : le lien n'en donne aucun.
- **« Ouvrir » mène au navigateur intégré** (`/liens-utiles/[id]`, pour une adresse web ; une page de
  l'application s'ouvre directement, cf. « Adresses ») : la page du lien dans une `iframe` qui
  occupe toute la place disponible, avec Précédent, Suivant, Recharger, l'adresse **en lecture seule**
  (décidé le 23/10/2026, d'abord prévue modifiable) et « Nouvel onglet », dont l'infobulle dit « S'ouvre
  dans un nouvel onglet de votre navigateur ».
- **Précédent / Suivant suivent l'historique du site affiché** (les clics faits dans la page), pas une
  liste tenue par l'app. Précédent n'est actif que **quand le site a ajouté une page à l'historique** (à sa première page,
  il revient alors à la liste, comme dans un navigateur) ; Suivant ne l'est qu'après un Précédent (cf.
  limites). Recharger rouvre l'adresse du lien.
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
- **Un lien vers une page de l'application** : la carte pointe directement vers le chemin (`toLinkHref`) et
  porte une icône « fenêtre » au lieu du globe. Si l'on ouvre quand même `/liens-utiles/[id]` (favori,
  adresse tapée), la page redirige (`router.replace`) ; `GET /link/[id]/frame` répond `internal`.
- **Précédent / Suivant, en pratique** : l'historique d'une `iframe` d'un autre domaine n'est pas lisible ;
  les boutons appellent `window.history.back()` / `forward()`, où chaque navigation de l'`iframe` s'ajoute
  (vérifié dans Chromium). `useLinkBrowser` détecte l'arrivée de pages du site de deux façons : un
  `load` de l'`iframe` (page rechargée), ou la **longueur de l'historique de la fenêtre**, sondée toutes
  les 300 ms, qui grandit à chaque `history.pushState` d'une application React Router / Vue Router. Un
  chargement qui suit un clic de bouton de moins de 1,5 s est le déplacement lui-même.
- **Un site qui n'écrit rien dans l'historique** (essayé le 23/10/2026 avec `formad8polo.lovable.app` : ses
  pages vivent en mémoire, l'adresse reste `/` quoi qu'on clique) n'a **rien à remonter**, ni ici ni dans un
  vrai navigateur, où Précédent quitterait le site. Précédent y reste donc grisé, plutôt que de renvoyer
  à la liste. Remède côté site : une route par page (React Router, une URL par rubrique) ; elle permet
  aussi d'ouvrir directement une page précise du site.
- Dérive connue : une page ajoutée **après** un Précédent, sans rechargement, remplace les pages « devant »
  sans changer la longueur de l'historique : Suivant reste actif sans effet.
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
- `app/(private)/liens-utiles/` : `page.tsx` et `[id]/page.tsx` (Server Components, `generateMetadata` depuis
  `APP_PAGES`), `components/` (`links-page-client`, `links-toolbar`, `card/`, `form/`, `modal/`,
  `selection-actions/`), `[id]/components/` (`link-browser-page-client`, `browser/`), `hooks/`, `services/`
  (`links.api`, `links.queries`, `links.abilities`, `links.utils`), `types/`.
- Tests : `features/links/tests/`, `app/api/v1/(links)/tests/`, `app/(private)/liens-utiles/tests/`.

## Points ouverts

- **Navigateur intégré sur de vrais sites** : essayé avec `formad8polo.lovable.app` (pages en mémoire, pas
  d'historique) et un site simulé à `pushState`. À essayer avec les autres liens de l'agence (site qui
  refuse l'affichage, adresse `http://`).
- **Icône des cartes** : la maquette dessine une icône par lien (livre, balance…) ; la table n'a pas de
  colonne d'icône, toutes les cartes portent un globe (or pour l'agence). Ajouter un champ « icône » si
  la direction le souhaite.
- **Base existante** : `seedDefaults` ne touche pas un rôle qui existe déjà. Patron et Employé déjà créés
  n'ont donc pas les droits `link:*` (l'Admin les a d'office) ; à leur donner à la main en attendant la
  page Rôles.
- Les pages sont faites : `/liens-utiles` (cartes, filtre, sélection, modale) et `/liens-utiles/[id]`
  (navigateur intégré). Aucun mock : elles appellent l'API réelle.
