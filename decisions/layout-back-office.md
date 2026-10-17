# Layout du back-office (sidebar, topbar, menu mobile)

En place · 17/10/2026 · `app/(private)/dashboard/`, `components/ui/animated-sidebar.tsx`

## Décision

- Le shell du back-office reprend la maquette `gdau6` (sidebar 256 px + topbar) sous le
  thème **lux** (`theme-lux` posé sur le wrapper du shell).
- Primitif : `AnimatedSidebar`, adapté de beui.dev (animations Motion) plutôt que le
  `Sidebar` shadcn. Il apporte le repli en rail d'icônes (ressort), un pill de survol
  partagé qui glisse d'un item à l'autre, un pill actif animé (`layoutId`), des sous-menus
  dépliés en cascade, un tiroir mobile avec piège à focus et blocage du scroll.
- **Mobile : menu hamburger** qui ouvre la sidebar en tiroir. La maquette mobile `GqPje`
  prévoit une tab bar flottante : choix de l'utilisateur, la tab bar n'est pas faite.
  Topbar mobile : avatar du compte à gauche, titre, hamburger à droite (demande de
  l'utilisateur, à l'inverse de la maquette qui met le logo à gauche).
- Topbar collante : transparente en haut de page, verre dépoli (`bg-lux-ink/85`,
  `backdrop-blur-lux-lg`, bordure, ombre) et plus compacte dès que la page défile.
- **Fil d'Ariane** : un composant unique, `components/shared/Breadcrumb/breadcrumb.tsx`
  (présentationnel, reçoit `items: { label, href? }[]`, le dernier est la page courante).
  La topbar le place au-dessus du titre ; `getBreadcrumb(pathname)` construit les niveaux
  depuis le menu (groupe › page, ou Tableau de bord › page, Compte › Mon profil). Il est
  masqué sur le tableau de bord, où il répéterait le titre. Les pages n'ont pas à en
  poser un : il s'affiche pour toutes.
- Toutes les URL du back-office sont des constantes : `DASHBOARD_ROUTES` dans
  `lib/routes.ts`. Le menu (`NAV_SECTIONS`) ne contient aucune URL en dur.
- Un seul groupe déplié à la fois ; changer de page déplie le groupe de la page.

- **Titre dépendant d'une donnée** : une page dont le titre vient d'une donnée chargée (la fiche d'un
  client : son nom) appelle `usePageHeader({ title, subtitle, parentHref })`. La topbar affiche alors ce
  titre et le sous-titre, et le fil d'Ariane nomme la page : « Agence Immobilière › Clients › Malick
  Drake » (la page de la route devient le niveau parent, cliquable via `parentHref`). `null` tant que la
  donnée charge (la topbar garde le titre de la route) ; l'en-tête disparaît avec la page. La maquette
  met un sous-titre sur toutes les pages ; seules les pages qui en fournissent un l'affichent.

## Règles

- Ajouter une page au menu : sa route dans `DASHBOARD_ROUTES`, puis l'entrée dans
  `NAV_SECTIONS` (`services/navigation.ts`). Le titre de la topbar en découle.
- `permission` sur une entrée masque le lien à qui ne l'a pas. Affichage seulement : la
  page et ses services revérifient (`requirePermission`). Un groupe vide disparaît.
- Les popups rendus en portail hors du shell (menus déroulants) posent eux-mêmes
  `theme-lux`, sinon ils prennent la palette `:root`.
- L'état replié/déplié desktop est gardé dans le cookie `dynasty8_sidebar`, relu par le
  layout. Raccourci : ⌘B / Ctrl+B.

## Où dans le code

- `components/ui/animated-sidebar.tsx` + `animated-sidebar-utils/` (`ease.ts`,
  `shared-layout-bg.tsx`) : primitif générique, tokens `--sidebar-*`.
- `app/(private)/dashboard/layout.tsx` : session, utilisateur courant, cookie.
- `components/` : `dashboard-shell`, `app-sidebar`, `dashboard-topbar`, `user-menu`.
- `services/navigation.ts` : menu, filtrage par permission, lien actif, titre de page.
- `components/page-header-provider.tsx` et `hooks/use-page-header.ts` : l'en-tête qu'une page donne à
  la topbar.
- `hooks/use-scrolled.ts` : bascule de la topbar au défilement.
- `app/globals.css` : `--sidebar-*` sous `.theme-lux`.

## Points ouverts

- Sous-items d'« Agence Immobilière » : absents de la maquette, repris de CLAUDE.md
  (Biens, Biens d'exception, Galerie, Locations - Ventes, Clients).
- Seuls Employés, Comptes et Rôles ont une permission (`employee|account|role:read`) : les
  autres ressources ne sont pas validées. Le Journal d'audit est visible de tous.
- La recherche globale (⌘K) et le bouton de thème de la topbar de la maquette ne sont pas
  faits.
- Les pages du menu n'existent pas encore : leurs liens mènent à une 404.
