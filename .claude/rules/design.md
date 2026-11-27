---
paths:
  - "app/**/*.tsx"
  - "components/**/*.tsx"
  - "app/globals.css"
  - "maquette/**/*.md"
---

# Design

- Maquette : `maquette/pencil-new.pen` — **fichier chiffré, uniquement via le MCP `pencil`**
  (jamais `Read`/`Grep`). En cas d'erreur « transport not connected », voir
  `maquette/decisions/pencil-reconnect.md`.
- Décisions par écran : `maquette/decisions/*.md` (IDs de frames + choix validés).
  Les lire avant d'implémenter la page correspondante.
- Design system **à trois thèmes**, **implémenté dans `app/globals.css`** (Tailwind v4) : **dynasty**, le
  thème **par défaut de tout le site** (`.dynasty` : ivoire, vert `#18713C`, jaune `#F2C335`, encre `#141412`,
  `maquette/palette-dynasty.md`, `decisions/theme-dynasty.md`), **Ivoire**, le clair (`:root`, fond `#F1EDE4`,
  `maquette/palette-ivoire.md`), et **lux**, le sombre (`.dark`, `maquette/design-tokens-v4.md`). Le thème se
  choisit par `next-themes` (« Mon profil › Apparence », `ThemeSelect` dans les barres du catalogue et du back-office, et l'entrée « Apparence » du
  menu du compte, qui ouvre une fenêtre avec la liste et « Appliquer » : `components/shared/ThemeSelect/`, Système / Clair / Sombre / Dynasty ; « Système » suit l'appareil, Clair ou Sombre,
  jamais Dynasty). `.dynasty` vient **après** `:root` et `.dark` dans `globals.css` : spécificité égale, le plus tardif
  gagne. Tokens et guide pour l'agent : `maquette/open-design/dynasty-8-lux/`. **État (23/11/2026)** : jetons,
  sélecteur, défaut et îlots verts (classe `isle` : barre latérale, navbar, pied de page) en place ; la recette
  du back-office, la relecture des bordures et quelques halos or restent à faire (`decisions/theme-dynasty.md`).
- **Couleurs : toujours les jetons sémantiques, qui prennent la valeur du mode.**
  `bg-background`, `text-foreground`, `bg-card`, `bg-secondary`, `text-muted-foreground`,
  `border-border` ; l'or **en fond** `bg-primary` (texte dessus : `text-primary-foreground`) ;
  et ceux du projet : `text-gold` (texte et icônes dorés : bronze en clair, l'or en sombre),
  `text-gold-display` (grand texte ≥ 24 px), `text-fg-2`, `text-meta`, `text-subtle`,
  `text-danger-text`, `bg-danger` / `text-danger-foreground`, `text-success`, `bg-surface-warm`,
  `bg-surface-sunk`. L'alpha prend l'échelle /8 /12 /16 /20 /25 /30 /40 /50 /65 /85 (une encre
  en alpha en clair, du crème en sombre : `border-foreground/12`, `bg-foreground/8`).
  **L'or `bg-primary` ne sert jamais de texte** (2,05:1 sur l'ivoire) : `text-gold`.
- **Teintes, contours, bords : jamais `primary/N`.** En dynasty `bg-primary` est le **jaune**, qui ne se lit pas
  sur l'ivoire (1,42:1) : ni texte, ni icône, ni bordure, seulement un fond avec `text-primary-foreground` dessus.
  Une **teinte décorative** : `bg-tint/16`, `border-tint/30` (un filet à 16-40 % ne passe jamais 3:1 : il ne porte
  **aucun état**) ; la bordure d'un **bouton contour** ou d'un élément **choisi, actif ou ouvert** : `border-line`
  (3,45:1 en dynasty) ou `border-tint` plein (5,19:1, sur une teinte `bg-tint/16`) ; la bordure d'un **fond `primary`**
  (case cochée, interrupteur) et d'elle seule : `border-primary-edge`. Dans Ivoire et lux ils valent l'or d'avant ; en
  dynasty le vert, le vert à 78 %, le vert plein et l'ambre. Le halo de focus (`--focus-halo`) est vert en dynasty.
- **Les primitives `lux-*`** (`--color-lux-*`) sont les valeurs **sombres fixes** ; elles ne
  servent plus qu'à définir `.dark` et les voiles sur photo (`bg-scrim-card|card-unavailable|hero-card|
  hero-vignette|hero-bottom`, `shadow-lux-nav|gold|alert-glow`, `backdrop-blur-lux-sm|lg`).
  Ne pas écrire `bg-lux-*` / `text-lux-*` dans un composant : il resterait sombre en clair.
- **Îlot encre** : tout ce qui est posé sur une photo (pastille, badge, bouton, texte sur voile),
  la navbar flottante et le pied de page du catalogue gardent leurs valeurs sombres dans les deux
  modes : on pose la classe **`dark`** sur l'élément (il reprend `.dark` pour tout son sous-arbre,
  `dark:` compris). Un logo blanc sur fond clair : `[filter:invert(1)_hue-rotate(180deg)] dark:filter-none`.
  Un menu ou popover ouvert dans un portail suit le mode de la page, sans classe de thème. **En dynasty**, la
  barre latérale, la navbar et le pied de page sont des **îlots verts** : on y pose la classe **`isle`** en plus
  (`.dynasty .isle` redéfinit les jetons de son sous-arbre ; hors dynasty elle ne fait rien) ; sur photo, un
  îlot `dark` prend l'encre `#141412` et le jaune à la place de l'or.
- Règles BO : un seul bouton or plein par page ; listes en cartes sauf besoin de tri /
  colonnes (alors tableau, cf. Locations - Ventes).
