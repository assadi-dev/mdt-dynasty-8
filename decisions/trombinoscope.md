# Trombinoscope

Page `/trombinoscope` et sa route `GET /api/v1/employees/team` en place, branchées sur l'API réelle · 22/10/2026 · `app/(private)/(entreprise)/trombinoscope/`, `features/employees/` (méthode `team`), `constants/team-member.ts`

## Décision

- **Une page de lecture** : l'équipe de l'agence en cartes portrait, d'après la maquette « BO Trombinoscope V4 »
  (`RD7HS`, relevée dans `maquette/decisions/bo-trombinoscope.md`) : barre d'outils (recherche + nombre de
  membres), grille de cartes, pagination. Ni sélection, ni bouton d'ajout : les fiches se gèrent dans
  **Employés**. Une carte ne mène nulle part (pas de lien), mais **un clic sur elle ouvre la fenêtre de fiche du
  membre** (11/11/2026, section « Fenêtre de fiche » ci-dessous).
- **Les données viennent des employés**, par une route à part : `GET /api/v1/employees/team`
  (`EmployeesServicesImpl.team`, pas de nouvelle feature). Elle rend `{ id, firstName, lastName, phone,
  photoUrl, role }` et **rien d'autre** : ni IBAN, ni date de naissance, ni secteurs, ni identifiant de
  connexion. `photoUrl` est l'adresse signée en lecture (comme la liste des employés).
- **Une session suffit, aucune permission** (décision du 22/10/2026, **à confirmer**) : le rôle Employé (grade
  d'entrée) n'a pas `employee:read`, et le lien « Trombinoscope » de la sidebar n'exige aucune permission. C'est
  l'annuaire de l'agence, vu de tout employé. Un compte suspendu ou archivé est déjà refusé par
  `AccountsServicesImpl.requireUser`. Si l'équipe doit rester privée à certains grades : exiger
  `dashboard:read` (déjà au catalogue, déjà donné à Employé) dans `team`, sans autre changement.
- **Ordre** (changé le 19/11/2026) : **par date de création décroissante par défaut** : les derniers arrivés d'abord, l'id
  départage deux fiches créées au même instant. Le contrat de liste (`orderBy`, `orderDirection`, `convention-api.md` §5)
  accepte deux tris, `createdAt` (le défaut) et `rank` ; le sens par défaut suit le tri demandé (décroissant pour
  `createdAt`, croissant pour `rank`). Le front demande toujours `createdAt` décroissant, l'utilisateur ne choisit pas. Le
  tri par rang, la décision d'origine (le plus haut rang d'abord : `roles.level` croissant, Admin, Patron, puis les
  autres, puis nom de famille, prénom, id ; une fiche sans grade **toujours en dernier**, dans les deux sens), reste
  disponible par `orderBy=rank`. Une fiche reprise de la V1 porte la date de l'import (la V2 n'importe pas les dates), pas
  celle de la V1.
- **Recherche** : chaque mot dans le prénom, le nom ou le téléphone, dans n'importe quel ordre. **Jamais
  l'IBAN** : une recherche qui le trouverait le révélerait à qui n'a pas le droit de le lire.
- **Qui apparaît** : toute fiche non archivée, y compris un employé dont le compte est suspendu et une fiche
  sans compte (affichée « Sans grade »).

## Fenêtre de fiche (11/11/2026)

Un clic sur une carte ouvre une fenêtre (`useModalController`, `MemberDetailModal`, largeur `md` = 448 px) avec
toutes les informations de l'employé. Elle reprend le panneau de détail de la page Employés (mêmes briques :
`DetailSection`, `DetailField`, `EmployeeDetailAccount`) : le portrait en haut (photo ou monogramme, nom, grade),
puis **Coordonnées** (téléphone, IBAN), **Identité** (genre, date de naissance), **Affectation** (zones, ou « Non
affecté ») et **Compte de connexion** (email, actif ou suspendu). Chaque valeur utile se copie (toast).

- **Ce que la fenêtre peut lire dépend du rôle.** La route du trombinoscope reste **sans** IBAN, date de naissance,
  zones ni compte (projection `TeamMember`, inchangée) : les ouvrir à tout employé aurait changé la décision
  ci-dessus. La fenêtre lit donc la fiche entière par `GET /api/v1/employee/[id]`, qui exige **`employee:read`**.
  `page.tsx` calcule ce droit côté serveur (`getTeamMemberAbilities` → `canReadEmployee`) : avec lui, la fenêtre
  charge la fiche (le haut s'affiche tout de suite, depuis la carte ; le reste suit, avec un squelette, puis un
  message et « Réessayer » en cas de panne, ou « Employé introuvable. » si la fiche a été supprimée entre-temps) ;
  **sans lui**, la route n'est pas appelée et la fenêtre montre ce que la carte affiche (nom, grade, photo, numéro)
  avec la mention « Les autres informations de la fiche sont réservées aux membres autorisés. ».
- **Même cache que la page Employés** : la fiche passe par `useFetchEmployee` (`EMPLOYEES.detail(id)`) ; modifier
  un employé la rafraîchit comme dans le panneau.
- **Pas d'action** dans la fenêtre (ni modifier, ni supprimer, ni changer la photo) : le trombinoscope reste en
  lecture, les fiches se gèrent dans Employés. Seuls fermer (croix, Échap, clic à côté) et copier sont possibles.
- **La carte** : un bouton qui la couvre en entier (`Afficher la fiche de Dominic Weston`, au clavier comme à la
  souris), le bouton rond de copie du numéro passe au-dessus (`z-20`) et ne l'ouvre pas ; le focus du bouton
  déclenche le même état « survolé » que la souris.
- **Pas de secteurs libres** (`sectors`) : comme le panneau des Employés, la fenêtre montre l'affectation par zones.
- **Maquette** : la fenêtre n'est pas dessinée ; elle suit le panneau de détail des Employés (`RbeMX`, portrait de
  240 px de haut). À dessiner si la maquette doit la couvrir.

## Pourquoi

- Réutiliser `GET /employees` aurait exigé `employee:read` et rendu l'IBAN et la date de naissance à tout le
  monde : le trombinoscope a sa propre projection, plus petite.
- Le rang vient de `roles.level` (la colonne dit déjà qu'elle « trie aussi le trombinoscope »,
  `database/drizzle/schemas/roles.ts`), pas d'un champ de la fiche : le grade est le rôle du compte.

## Règles

- **Nom** : « Prénom Nom » (`toFullName`, règle 20 de `convention-code.md`). La maquette écrit « Weston
  Dominic » (ordre de la V1) : la règle prime. Les initiales du monogramme suivent le même ordre.
- **Grade** : le nom du rôle tel qu'il est en base (« Employé », jamais « Employée » comme sur la maquette :
  on ne féminise pas un rôle créé depuis le back-office). Rang 0 ou 1 (Admin, Patron : `level <=
  DEFAULT_ROLES.patron.level`, même règle que `GradeBadge` des Employés) : pastille **or pleine avec couronne** ;
  les autres : pastille de verre avec mallette.
- **Photo** : elle remplit la carte sous un dégradé (`bg-scrim-hero-bottom`). Sans photo, ou si son adresse ne
  charge pas (signature périmée), le monogramme doré et « Photo non renseignée ».
- **Numéro** : ce sont des numéros **du jeu**, donc pas de lien `tel:`. La pastille ne porte **que le numéro**
  (« 555-1979 »), au repos comme au survol : pas de mot « Appeler » (retiré le 23/10/2026, dans l'app **et** sur
  la maquette). Au survol (ou focus dans la carte), elle passe à l'or et un bouton rond **copie** le numéro (toast
  par `@/lib/toaster`). Ce bouton reste visible sur écran tactile (`pointer-coarse`) et atteignable au clavier
  (largeur nulle au repos, le focus l'ouvre).
- **Transition d'apparition au survol** (23/10/2026) : la carte (contour or, halo), la pastille (fond, couleur,
  graisse) et le bouton de copie changent **ensemble, en 250 ms, `ease-out`**, dans les deux sens. Le bouton
  apparaît : sa largeur s'ouvre (la pastille lui cède la place), il se fond (opacité 0 → 1), glisse de 8 px
  depuis la droite et grandit de 75 % à 100 %. Sous `prefers-reduced-motion` : aucune transition, l'état change
  d'un coup. Piège Tailwind v4 : `scale-*` et `translate-*` sont les propriétés CSS `scale` et `translate`, pas
  `transform` ; elles doivent figurer dans `transition-[…]` sous ces noms, sinon le zoom et le glissement se
  font d'un coup pendant que l'opacité se fond.
- **Grille** : deux cartes par ligne sur mobile ; dès `sm`, colonnes de 190 px minimum (`auto-fill`) : cinq sur la
  colonne de 1128 px de la maquette (cartes de 212,8 × 300 px, 16 px d'écart), quatre quand la sidebar est
  dépliée sur un écran plus étroit. 15 membres par page (choix 15 / 30 / 60), état dans l'URL (nuqs).
- **Fraîcheur** : créer, modifier, supprimer un employé invalide `TEAM_MEMBERS.collection`
  (`use-employee-mutation.ts`) ; sans cela le trombinoscope garderait l'ancienne équipe pendant `staleTime`
  (60 s). Une suspension ne change rien à ce qu'il affiche : pas d'invalidation.

## Où dans le code

- Page : `app/(private)/(entreprise)/trombinoscope/` — `page.tsx` (Server Component, calcule les droits),
  `components/trombinoscope-page-client.tsx`, `trombinoscope-toolbar.tsx`, `card/` (`member-card`,
  `member-portrait`, `role-chip`, `member-card-grid`, `members-empty`), `modal/member-detail-modal.tsx`,
  `hooks/` (`use-team-members-list`, `use-fetch-team-member-collection`, `use-member-detail-modal`),
  `services/team-members.{api,queries,abilities}.ts`, `types/team-member.ts` (`TeamMemberAbilities`), `tests/`.
- Route : `app/api/v1/(employees)/employees/team/route.ts`.
- Feature : `features/employees/` — `TeamMemberSchema`, `listTeamSchema`, `TEAM_SORT_FIELDS` (`dto/schema.ts`),
  `findTeamPage` (`repositories/read.ts`), `team` (`services.ts`, contrat dans `entities/services.ts`).
- Textes : `constants/team-member.ts` (`TEAM_MEMBER`). Titre et description : `APP_PAGES.trombinoscope`.

## Vérifié

- Tests unitaires : service (session seule, projection, signature qui échoue), validator, route, appel API,
  page (25 tests dans `tests/`).
- **Requête SQL sur une base jetable** (migrations réelles, supprimée ensuite) : ordre rang / nom / prénom, grade
  absent en dernier dans les deux sens, trois pages sans doublon ni trou, recherche (ordre des mots,
  téléphone, jokers `%` `_` littéraux), IBAN introuvable, fiche archivée exclue, page hors limites vide.
- **Rendu dans un navigateur** (Playwright, API simulée, vraies photos de la maquette) : 5 colonnes de
  212,8 × 300 px à 1440 px, 4 à 1040 px, 2 de 173 px à 390 px, état de survol conforme à la maquette.
- **Transition mesurée image par image** : opacité, largeur, zoom, décalage et fond de la pastille passent par des
  valeurs intermédiaires pendant ~300 ms, à l'aller et au retour ; `transition-property: none` en mouvement réduit.

## Points ouverts

- **Permission** : session seule, ou `dashboard:read` (voir « Décision »). À trancher.
- **Suspendus** : un employé suspendu reste affiché. À cacher ? Non demandé : non fait.
- **Fenêtre de fiche** : la fiche entière demande `employee:read`. Si l'équipe doit voir plus (genre, affectation)
  sans ce droit, il faut l'ajouter à la projection `TeamMember` — une décision de confidentialité, pas de
  présentation.
- **Menu « … »** de la carte au survol (maquette) : non fait, la maquette ne dessine pas son contenu et aucune
  action n'est définie. À reprendre quand on saura quoi y mettre.
- **Sous-titre** « L'équipe de l'agence en un coup d'œil » sous le titre : la topbar ne l'affiche que via
  `usePageHeader`, qui doublerait le fil d'Ariane (« Trombinoscope › Trombinoscope »). Il est repris dans la
  description de la page (`APP_PAGES.trombinoscope.description`, onglet du navigateur). Même limite que Clients.
- **Filtre par grade** : absent de la maquette (la liste des rôles n'était pas connue). La route sait déjà
  rendre le grade de chacun ; le filtre se ferait comme celui de la page Employés.
- **Hydratation** : la console de dev signale une différence d'`id` Base UI sur le champ de recherche. Elle existe
  déjà sur `/connexion` (page non touchée) : un défaut de l'app, pas de cette page. Non traité.
