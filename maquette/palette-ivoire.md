# Palette « Ivoire » — déclinaison claire de tout le site (catalogue et back-office)

> **Mise à jour du 23/11/2026** : un **nouveau thème « dynasty »** (vert `#18713C`, jaune `#F2C335`, encre `#141412` sur le même fond ivoire) devient le **thème par défaut de tout le site** et le quatrième choix du sélecteur ; Ivoire reste un choix (« Clair »). Variante C « Forêt » retenue.
> Cf. [palette-dynasty.md](palette-dynasty.md) et `decisions/theme-dynasty.md`. Ce qui suit reste la référence du thème Clair.

Proposition du 22/11/2026, **à valider**. Elle vaut pour **l'ensemble du site** : le catalogue public (accueil, `/properties`, fiche d'un bien, `/decorators`, connexion) **et** le
back-office. **Implémentée dans le code le 22/11/2026** (Tailwind, CSS et composants, branche `feat/couleurs-theme-ivoire`, voir « Implémentation »). Dessinée dans Open Design (projet « Dynasty 8 — Back-office ») : la liste du journal d'audit (trames sombres décrites dans
`decisions/bo-journal-audit.md`) et la page `/properties` du catalogue, chacune en copie Ivoire, voir « Aperçu » plus bas.

**Point de départ** : le fond de page est **`#F1EDE4`** (choix de l'utilisateur, 22/11/2026). Tout le reste en découle.

La palette actuelle (`design-tokens-v4.md`, `open-design/dynasty-8-lux/tokens.css`) est sombre : encre `#0B0908`, crème pour le texte, or pour l'accent. « Ivoire » en est
l'**inverse chaud** : mêmes familles (or, encre, crème), rôles échangés. Le fond `#F1EDE4` a la même teinte (≈ 41–42°) que l'or `#C9A24B` : l'or n'est pas une couleur
rapportée, il est de la même famille que le papier.

## Principe

1. **Papier chaud, jamais blanc.** Le fond est l'ivoire `#F1EDE4`, les cartes montent d'un cran (`#FBF9F4`), les zones enfoncées descendent d'un cran (`#E8E2D5`).
   Ni blanc pur ni noir pur : le texte est une encre brune `#1F1A14`.
2. **L'or reste l'unique accent, mais il se dédouble.** L'or `#C9A24B` ne tient que **en fond** (bouton plein, pastille, barre active) : posé sur ivoire il ne fait que
   2,05:1, illisible en texte. Pour tout **texte et icône dorés**, on prend le **bronze `#7D5C0F`** (5,27:1). Un seul bouton or plein par page, comme avant.
3. **Le relief vient des bordures en encre alpha**, l'inverse du crème alpha du sombre, avec les mêmes paliers (/8 /12 /16 /20). Les ombres restent rares, chaudes
   (brun, pas noir) et très douces.
4. **Ivoire pour le papier, encre pour ce qui est posé sur une photo.** Une photo reste une photo : ses voiles, ses badges, son verre et son texte gardent **exactement** leurs
   valeurs sombres actuelles (« îlots encre », section suivante). Un texte crème sur un voile d'encre est lisible quelle que soit l'image ; un texte encre ne le serait pas.

## Palette (le papier)

### Fonds

| Token | Hex | Usage | Remplace (sombre) |
|---|---|---|---|
| `--bg` | **`#F1EDE4`** | fond de page, topbar | `#0B0908` |
| `--surface` | `#FBF9F4` | cartes, tableau, champs, fenêtres, menus, popover de filtres, feuille du bas | `#17130F` |
| `--surface-sunk` | `#E8E2D5` | sidebar, en-tête de tableau, lignes enfants d'un lot, chips, squelettes, **section Galerie de l'accueil** (rythme) | `#141210` / `#100D0C` / `rgba(11,9,8,.45)` |
| `--canvas` | `#DDD7C8` | toile de présentation autour de la trame 1440 px (n'existe pas dans l'app) | `#060504` |

### Texte

| Token | Hex | Sur `--bg` | Sur `--surface` | Usage |
|---|---|---|---|---|
| `--fg` | `#1F1A14` | 14,78 | 16,41 | texte principal, titres, noms, nom du bien |
| `--fg-2` | `#4A4034` | 8,67 | 9,62 | descriptions, accroche, résumés de ligne |
| `--muted` | `#6A5F4E` | 5,35 | 5,94 | texte secondaire, icônes d'action, en-têtes de colonne |
| `--meta` | `#71664F` | 4,84 | 5,37 | libellés, compteurs, placeholders, heure sous la date |
| `--text-disabled` | `#A99F8B` | 2,24 | 2,49 | **icône désactivée uniquement** (jamais du texte à lire) |

Les contrastes sont **calculés** (WCAG), pas estimés. Sur `--surface-sunk`, `--meta` tombe à 4,38 : y mettre `--muted` (4,84) pour le texte.

### Or et bronze (l'accent)

| Token | Valeur | Usage | Contraste |
|---|---|---|---|
| `--accent` | `#C9A24B` | fond du bouton plein, barre active, pastille, anneau de focus | encre dessus : **7,20** |
| `--accent-on` | `#1F1A14` | texte et icône **sur or** : l'encre, jamais le blanc | (blanc sur or : 2,28, refusé) |
| `--accent-strong` | **`#7D5C0F`** | texte et icônes dorés sur ivoire : item de menu actif, eyebrow, « Tout voir », **prix**, montant, lien, bordure de focus | bg 5,27 · surface 5,85 · sunk 4,77 · or/16 4,74 |
| `--accent-display` | **`#9A7420`** | **grand texte doré** (≥ 24 px : « Biens » et le chiffre du compteur du catalogue, prix de la fiche) : plus lumineux que le bronze, il garde la couleur or et passe le seuil des grands textes (3:1) | bg 3,67 · surface 4,08 |
| `--accent-line` | `rgba(125,92,15,.60)` | bordure d'un bouton contour et d'un chip doré actif (l'or/40 aplati ne fait que 1,3:1 sur ivoire) | 2,47 (le libellé en `--accent-strong` porte la lisibilité) |
| `--accent-hover` | `#BB9540` | survol du bouton or (`color-mix(accent, accent-strong 18 %)`) | encre dessus 6,16 |
| `--accent-active` | `#B28D39` | appui (`color-mix(accent, accent-strong 30 %)`) | encre dessus 5,56 |

Or en alpha, **mêmes paliers** que le sombre (/8 /12 /16 /20 /30 /40 /50), ici aplatis sur `--bg` pour repère :

| Palier | `rgba(201,162,75,…)` | Sur `--bg` | Où |
|---|---|---|---|
| /8 | `.08` | `#EEE7D8` | survol de ligne |
| /12 | `.12` | `#ECE4D2` | chips, médaillon d'une action métier |
| /16 | `.16` | `#EBE1CC` | fond actif : item de menu, onglet de catégorie, bouton à bascule actif |
| /20 | `.20` | `#E9DEC5` | filets dorés |
| /40 · /50 | `.40` · `.50` | `#E1CFA7` · `#DDC898` | fond d'un panneau doré (jamais une bordure seule : voir `--accent-line`) |

Le texte `--accent-strong` reste ≥ 4,7:1 sur ces fonds (4,74 sur /16).

### Bordures (encre en alpha)

| Token | Valeur | Sur `--bg` | Sur `--surface` | Usage |
|---|---|---|---|---|
| `--border-soft` | `rgba(31,26,20,.08)` | `#E0DCD3` | `#E9E7E2` | filets de tableau, séparateurs |
| `--border` | `rgba(31,26,20,.12)` | `#D8D4CB` | `#E1DED9` | cartes, champs, menus, **bordure extérieure d'une carte de bien** |
| `--border-strong` | `rgba(31,26,20,.20)` | `#C7C3BA` | `#CFCCC7` | avatar, chips de la fiche d'un bien (remplace `--lux-cream-20` hors photo) |

### Sémantique

| Token | Hex | Usage | Contraste |
|---|---|---|---|
| `--danger` | `#C2200E` | icône et fond plein de la suppression (existe déjà : `lux-alert-strong`) | bg 5,13 · surface 5,69 |
| `--danger-text` | `#A91B0B` | texte « Supprimé », valeur barrée, toast d'erreur, chip « NON DISPONIBLE » de la fiche | bg 6,31 · sur danger/12 5,20 |
| teintes de danger | `rgba(194,32,14,.08 / .12 / .16)` | fond d'étiquette, de bandeau, de chip, de ligne retirée ; bordure de chip : `.40` | — |
| `--success` | `#36632F` | « Restauré » réussi, toast de succès (hors V4 : sauge assombrie) | bg 6,03 · sur success/12 5,08 |
| `--warn` | = `--accent-strong` | avertissement, restauration partielle | 5,27 |
| `--stone` | `#8C8676` | état neutre « masqué / indisponible », icône seulement | 3,11 (icône, pas texte) |

### Relief et voiles

| Token | Valeur | Remplace |
|---|---|---|
| `--elev-raised` | `0 14px 40px -12px rgba(58,42,16,.22)` | ombre noire `.40` des menus, du popover de filtres et de la barre d'actions |
| ombre des menus déroulants | `0 16px 40px rgba(58,42,16,.18)` | `rgba(0,0,0,.6)` |
| ombre du bouton or **sur ivoire** | `0 8px 26px -6px rgba(125,92,15,.35)` | `shadow-lux-gold` (reste telle quelle **sur photo**) |
| `--focus-ring` | `0 0 0 3px rgba(201,162,75,.30)` + bordure `--accent-strong` | halo or `.16` (trop pâle sur ivoire : 1,1:1 contre le fond) |
| voile de fenêtre | `rgba(31,26,20,.45)` | `rgba(11,9,8,.78)` : un voile encre plus léger |
| barre de défilement | `rgba(31,26,20,.28)` | `rgba(242,236,225,.28)` |
| fondu bas d'une fenêtre qui défile | `--surface` à 0 % → `--surface` | `rgba(23,19,15,0)` → `--surface` |

## Les îlots encre : ce qui est posé sur une photo ne change pas

Ces valeurs sont **fixes**, elles ne basculent pas avec le thème. Ce sont celles de `tokens.css` / `app/globals.css` aujourd'hui ; les classes `bg-lux-ink/65`,
`bg-scrim-card`, `text-lux-cream`, `border-lux-cream/20`… **posées sur une photo** restent donc correctes.

| Élément | Valeur (inchangée) |
|---|---|
| Voiles sur photo | `scrim-card`, `scrim-card-unavailable`, `scrim-portrait`, `scrim-hero-*` : encre `#0B0908` de 0 à 90–98 % |
| Texte sur photo ou sur îlot | crème `#F2ECE1` (16,6:1 sur le pied) · sous-texte `#D8CFC0` · secondaire `#B4A891` |
| Or sur photo ou sur îlot | or doux `#E3C88E` : eyebrows, icônes, tag « Exclusivité » |
| Verre | `rgba(11,9,8,.65)` + flou 12 / 20 px : nav, badge « N biens », compteur de photos, prev/next, « +N » |
| Bordure sur photo | `rgba(242,236,225,.20)` ; bordure de verre `rgba(201,162,75,.20 à .30)` |
| Panneau verre d'une carte de bien | disponible `#1C140A`/85 · indisponible `#141210`/85 (`--stone` en alpha) |
| Badge RÉSERVÉ / LOUÉ | fond `#C2200E`/85, bordure `#FF8A70`/40, texte `#FFF1ED`, point `#FF6A4D` + lueur |
| Ombre du bouton or sur photo | `0 8px 26px -4px rgba(201,162,75,.40)` |
| Pied de page | fond `#0E0C0B` ; texte crème 16,60 · liens `#C3B9A6` 10,05 · secondaire `#B4A891` 8,32 · méta `#8E8471` 5,29 · or doux 12,00 |

**Noms dans `tokens-ivoire.css`** : `--ink`, `--ink-deep` (pied de page), `--ink-1` / `--ink-2` / `--ink-3` (surfaces d'encre), `--on-ink` (crème), `--on-ink-2`, `--on-ink-nav`,
`--on-ink-muted`, `--on-ink-dim`, `--on-ink-gold`, `--on-ink-alert*`. Ils existent à part parce que les alias de la palette sombre (`--lux-gold-soft`, `--lux-alert-soft`…) suivent,
eux, le papier.

**La navbar change d'opacité hors du hero** (constaté en dessinant `/properties`). Le verre `encre/65` est pensé pour flotter sur une photo. Posé sur de l'ivoire, il donne `#5C5955`,
un gris brun terne où le texte des liens ne fait que **3,59:1**. Sur une page sans hero la pastille passe à **`encre/94`** (`#191715` : liens 9,20, crème 15,20, or doux 11,00). Au-dessus
du hero de l'accueil, le verre `/65` reste valable ; au défilement, l'état « réduit » (`/85`, `#2E2B29` : liens 7,24) l'était déjà.

## Catalogue public, zone par zone

| Zone | En ivoire (papier) | En encre (îlot) |
|---|---|---|
| **Accueil › hero** | — | plein écran photo ou vidéo, voiles `scrim-hero-*`, carte hero, tag, badge « N biens », texte crème, bouton rond « Découvrir ». **Le bas du hero a un bord franc** : le fondu actuel vers l'encre rejoignait un fond sombre qui n'existe plus, et un fondu vers l'ivoire délaverait le texte du hero |
| **Nav flottante** | — | pastille d'encre sur toute la page (liens `--on-ink-nav`, lien actif or/14 + crème), `--elev-raised` ; verre `/65` au-dessus du hero, **`/94` ailleurs** (voir ci-dessus). Sur les sections ivoire, c'est une pastille sombre qui flotte : elle reste la signature de la marque (variante ivoire dans les questions) |
| **Sections** « Biens d'exception », « La galerie », « Les signatures » | fond `--bg` (la Galerie en `--surface-sunk`), titres `--fg`, eyebrow et « Tout voir » `--accent-strong` ; onglets de catégorie : repos `--surface` + `--border` + `--fg-2`, actif or/16 + `--accent-strong` + `--accent-line` | — |
| **Carte de bien** (313 × 400) | bordure extérieure `--border` (la bordure crème `/18` devient invisible sur ivoire) | photo, voile, panneau verre, badge de statut, point d'état |
| **`/properties`** | en-tête (« Tous nos » `--fg`, « Biens » et le chiffre du compteur `--accent-display`, unité `--fg-2`, précision `--muted`), barre de filtres (champs `--surface` + `--border`, rayon 6, focus : bordure `--accent-strong` + `--focus-ring`), popover de filtres (`--surface` + `--border` + `--elev-raised`), squelettes `--surface-sunk`, états vide et erreur | cartes de bien (voir ci-dessus) |
| **Fiche `/properties/[id]`** | nom `--fg`, accroche `--fg-2`, **prix `--accent-strong`**, chips état / type / catégorie (`--surface` + `--border-strong`), chip « NON DISPONIBLE » (fond danger/12, bordure danger/40, texte `--danger-text`), carte résumé (`--surface` + or/30), Description (`--fg-2`, titres `--fg`, liens `--accent-strong`), cadre de la carte `GtaMap` et ses boutons de zoom (`--surface`, à vérifier au rendu), Biens similaires | photo principale, rail de vignettes (bordure `--border`, vignette active `--accent`), « +N », **visionneuse `react-photo-view` (reste sombre)** |
| **`/decorators`** | panneau de recherche et de tri (`--surface`), fenêtre d'un décorateur (`--surface`, voile ci-dessus), coordonnées en `--fg-2` | carte portrait 250 × 340 (photo + `scrim-portrait`, nom crème) |
| **Connexion, création du premier Admin** | carte `--surface` sur `--bg`, champs, un bouton or plein | — |
| **Pied de page** | — | encre `#0E0C0B` : il ancre la page (variante `--surface-sunk` dans les questions) |
| **Bouton « retour en haut »** | `--surface` + `--border` + icône `--accent-strong` | — |

## Back-office : la sidebar, un choix à faire

- **A — claire (recommandée).** Fond `--surface-sunk` `#E8E2D5`, bordure droite `--border`, texte `--fg-2`, icônes `--muted`, **item actif** : fond or/16 et texte `--accent-strong`
  (4,74). Une seule ambiance de bout en bout, plus légère, et le bouton or de la page reste le seul point fort.
- **B — encre.** On garde la sidebar sombre actuelle (`#1B1712`, texte `#F2ECE1` 15,16, item actif or/16 + `#E3C88E` 10,97) autour d'un contenu ivoire. Plus de contraste et
  de « luxe », mais deux univers dans l'écran, et la sidebar capte l'œil avant la page. Elle serait alors un îlot encre de plus.

## Équivalences pour la copie du journal (et pour le reste)

Tous les `var(--…)` que la page du journal lit (relevé sur `journal-audit.css`, `bo.css` et `journal-audit.html`) et ses couleurs en dur. Rayons, typographie, espacements et
mouvement **ne changent pas**.

| Dans la page sombre | Devient |
|---|---|
| `--bg`, `--surface` | `--bg`, `--surface` (valeurs ci-dessus) |
| `--fg`, `--fg-2`, `--muted`, `--meta` | idem, valeurs ci-dessus |
| `--border`, `--border-soft` | idem, encre en alpha |
| `--accent` en **fond ou bordure** | `--accent` (inchangé) ; une bordure dorée seule → `--accent-line` |
| `--accent` en **texte ou icône** (une grande part des 41 usages) | **`--accent-strong`** |
| `--accent-on` | `--accent-on` = encre `#1F1A14` |
| `--lux-gold-8/12/16/20/30/40/50` | inchangés (mêmes `rgba` or) |
| `--lux-gold-soft` (9 usages : initiales, icônes, eyebrows) | `--accent-strong` (sauf sur photo ou îlot : inchangé) |
| `--lux-alert-soft` (7 usages : « Supprimé », valeur barrée) | `--danger-text` (sauf sur photo : inchangé) |
| `rgba(255,106,77,.08 / .12 / .14 / .16)` | `rgba(194,32,14,.08 / .12 / .12 / .16)` (le `.14` rejoint le palier `.12`) |
| `rgba(255,138,112,.5)` (trait de la valeur barrée) | `rgba(194,32,14,.40)` |
| `--lux-text-disabled` | `--text-disabled` |
| `--lux-cream-20` | `--border-strong` (hors photo) |
| `--lux-glass` | `rgba(241,237,228,.72)` dans le back-office ; inchangé sur photo (nav, badges) |
| `--lux-surface-2`, `rgba(11,9,8,.45)` (lignes d'un lot, chip de l'en-tête) | `--surface-sunk` |
| `--elev-raised`, ombre des menus | voir « Relief et voiles » |
| `#060504` (toile de la trame) | `--canvas` |
| `rgba(11,9,8,.78)` (voile derrière la fenêtre) | `rgba(31,26,20,.45)` |

**À surveiller dans la copie** : les médaillons de catégorie gardent leur logique. Or (action métier) : fond or/12 + icône `--accent-strong` ; neutre (compte, équipe,
sécurité, paramètres, agence, privé) : fond `--surface-sunk` + icône `--muted` ; rouge (suppression) : fond danger/12 + icône `--danger`. Le montant (« pastille or ») passe en
`--accent-strong` sur or/12.

## Bloc CSS à poser après `tokens.css` (copie claire)

Ne redéfinit que les couleurs et le relief du papier ; le reste de `tokens.css` s'applique tel quel. Les îlots encre ont leurs tokens fixes `--ink-*` / `--on-ink-*`
(en bas du bloc) ; les voiles sur photo (`--lux-scrim-*`) ne bougent pas.

```css
:root {
  /* Fonds */
  --bg: #F1EDE4;
  --surface: #FBF9F4;
  --surface-sunk: #E8E2D5;
  --canvas: #DDD7C8;

  /* Texte */
  --fg: #1F1A14;
  --fg-2: #4A4034;
  --muted: #6A5F4E;
  --meta: #71664F;
  --text-disabled: #A99F8B;

  /* Bordures (encre en alpha) */
  --border: rgba(31, 26, 20, 0.12);
  --border-soft: rgba(31, 26, 20, 0.08);
  --border-strong: rgba(31, 26, 20, 0.20);

  /* Accent */
  --accent: #C9A24B;
  --accent-on: #1F1A14;
  --accent-strong: #7D5C0F;
  --accent-display: #9A7420;                /* grand texte doré, ≥ 24 px */
  --accent-line: rgba(125, 92, 15, 0.60);
  --accent-hover: color-mix(in oklab, var(--accent), var(--accent-strong) 18%);
  --accent-active: color-mix(in oklab, var(--accent), var(--accent-strong) 30%);

  /* Sémantique */
  --danger: #C2200E;
  --danger-text: #A91B0B;
  --success: #36632F;
  --warn: var(--accent-strong);
  --lux-stone: #8C8676;

  /* Relief */
  --elev-raised: 0 14px 40px -12px rgba(58, 42, 16, 0.22);
  --shadow-gold: 0 8px 26px -6px rgba(125, 92, 15, 0.35);
  --focus-ring: 0 0 0 3px rgba(201, 162, 75, 0.30);
  --lux-glass: rgba(241, 237, 228, 0.72);   /* verre du back-office ; la nav sur photo garde rgba(11,9,8,.65) */

  /* Îlots encre : valeurs FIXES (photos, navbar, pied de page) */
  --ink: #0B0908;
  --ink-deep: #0E0C0B;
  --ink-1: #17130F;
  --ink-2: #141210;
  --ink-3: #1C140A;
  --on-ink: #F2ECE1;
  --on-ink-2: #D8CFC0;
  --on-ink-nav: #C3B9A6;
  --on-ink-muted: #B4A891;
  --on-ink-dim: #8E8471;
  --on-ink-gold: #E3C88E;
  --on-ink-alert: #FF6A4D;
  --on-ink-alert-soft: #FF8A70;
  --on-ink-alert-text: #FFF1ED;
  --ink-alert-strong: #C2200E;

  color-scheme: light;
}
```

## Pour le code : ce que « tout le site » implique

**État actuel (relevé le 22/11/2026).** `ThemeProvider` (`next-themes`, `attribute="class"`, `defaultTheme="system"`) enveloppe toute l'app, et « Mon profil › Préférences » a une carte de
thème : le back-office a donc déjà un clair (`:root`, le gris shadcn par défaut) et un sombre (`.dark`). Le catalogue, lui, force `.theme-lux` (sombre) par
`app/(public)/layout.tsx`, quel que soit le choix.

**Proposition.** Ivoire devient le **thème clair** (`:root`) du site entier ; le lux sombre devient son **thème sombre** (`.dark`) ; `.theme-lux` disparaît et le catalogue suit le
thème du visiteur (système par défaut). Les deux palettes existent alors, rien à jeter. Si l'utilisateur préfère supprimer le sombre, `.dark` et la carte de thème de « Mon profil » partent avec.
Correspondance avec les variables shadcn pour le clair :

| Variable shadcn | Valeur |
|---|---|
| `--background` | `--bg` `#F1EDE4` |
| `--foreground` | `--fg` `#1F1A14` |
| `--card`, `--popover` | `--surface` `#FBF9F4` |
| `--card-foreground`, `--popover-foreground` | `--fg` |
| `--primary` | `--accent` `#C9A24B` |
| `--primary-foreground` | `--accent-on` `#1F1A14` |
| `--secondary`, `--muted` | `--surface-sunk` `#E8E2D5` |
| `--muted-foreground` | `--muted` `#6A5F4E` |
| `--accent` (shadcn : fond de survol / actif) | or/16 aplati sur `--bg` : `#EBE1CC` |
| `--accent-foreground` | `--accent-strong` `#7D5C0F` |
| `--destructive` | `--danger` `#C2200E` |
| `--border`, `--input` | `#D8D4CB` (encre/12 aplatie sur `--bg`) |
| `--ring` | `--accent-strong` `#7D5C0F` |
| `--sidebar` | `--surface-sunk` `#E8E2D5` (option A) |
| `--sidebar-accent` / `-accent-foreground` | or/16 `#EBE1CC` / `--accent-strong` |

Piège : le `--accent` de shadcn (fond de survol) n'est **pas** le `--accent` de ces tokens (l'or). Dans la copie Open Design on garde les noms de `tokens.css`.

**Ampleur, et pourquoi ce n'est pas un simple changement de variables.** 307 fichiers de `app/` et `components/` lisent les primitives `lux-*` **directement** dans leurs classes
Tailwind : 163 dans le back-office (`dashboard`), 50 dans `components/shared`, 28 dans `(public)`, 23 dans `admin`, 17 dans `profil`. Environ 880 occurrences de `lux-cream`, 660 de
`lux-gold`, 275 de `lux-muted`, 170 de `lux-ink`, 146 de `lux-surface-1`. Échanger seulement les valeurs des primitives (crème ⇄ encre) casserait ce qui ne doit pas basculer :

- 51 `text-lux-ink` : le texte sur or, qui doit **rester encre** ;
- 162 `text-lux-gold` et 62 `text-lux-gold-soft` : du texte doré, qui doit passer au **bronze** ;
- 56 `text-lux-alert-soft` : du texte rouge, qui doit passer à `--danger-text` ;
- tout ce qui est posé sur photo ou sur verre (6 `bg-scrim-*` dans 4 fichiers, 9 `backdrop-blur-lux-*`, les badges) : les **îlots encre**, à ne pas toucher.

Il faut donc une couche de tokens sémantiques qui bascule avec le thème, un remplacement outillé des classes, puis une revue des îlots, page par page. C'est une migration à
**cadrer avant tout code** (branche dédiée, comme pour le journal d'audit), pas une retouche de `globals.css`. Cette fiche ne fait que fixer les couleurs.

## Aperçu : la liste du journal en Ivoire (fait le 22/11/2026)

Dans le projet Open Design « Dynasty 8 — Back-office », **sans toucher aux trames sombres** :

| Fichier | Rôle |
|---|---|
| `journal-audit-ivoire.html` | la liste, 1440 px, copie de `journal-audit.html` (même contenu, mêmes icônes, mêmes photos) |
| `tokens-ivoire.css` | le bloc CSS ci-dessus, chargé après `tokens.css`, plus les alias de la palette sombre (`--lux-gold-soft` → bronze, `--lux-alert-soft` → `--danger-text`…) |
| `journal-audit-ivoire.css` | **uniquement les écarts** avec la page sombre : sidebar claire, texte doré → bronze, rouge en dur, case à cocher |

Capture : `images/bo-journal-audit-ivoire-v4.png`. Sidebar : option **A (claire)**, la recommandée. Le rendu a été vérifié dans un navigateur à 1440 px ; aucune erreur de page.

Un seul écart de contenu avec la trame sombre : le montant de la location affiche **« 12 500 $ / jour »** au lieu de « / mois » (une location se paie par jour, cf. `decisions/bo-journal-audit.md`).

Les six autres trames du journal (sélection, période, description, détail, restauration, mobile) ne sont pas déclinées : elles demanderaient des règles de plus (menus, fenêtres, voiles, toasts),
à faire si le rendu de la liste convainc.

## Aperçu : `/properties` du catalogue en Ivoire (fait le 22/11/2026)

Même projet Open Design, trames sombres intactes. Les dimensions viennent du code (`app/(public)/(catalog)/properties/` et `app/(public)/catalog/components/`), les 12 photos et les
noms de la Galerie du mock (`public/mocks/properties/`, 3 biens indisponibles), le logo de `public/logo.png`.

| Fichier | Rôle |
|---|---|
| `catalogue-biens-ivoire.html` | la page, 1440 px : navbar, en-tête et compteur, panneau de filtres, 12 cartes, pied de liste, pied de page |
| `catalogue-biens-ivoire.css` | la mise en page, avec les valeurs du code (cartes 313 × 400, grille 4 colonnes, navbar 1296 × 72, polices Cormorant et Jost) |
| `tokens-ivoire.css` | complété : `--accent-display` et les tokens fixes `--ink-*` / `--on-ink-*` |
| `assets/biens/*.jpg`, `assets/logo.png` | les photos et le logo |

Capture : `images/catalogue-biens-ivoire-v4.png`. Vérifié dans un navigateur à 1440 px : cartes de 313 × 400, grille de 1312 px, polices et photos chargées.

**Ce que l'application de la palette a montré**

- **La navbar** doit être presque opaque hors du hero (voir « Les îlots encre »).
- **Un cran de plus pour le grand texte doré** : « Biens » (54 px) et le chiffre du compteur (44 px) en bronze `#7D5C0F` passent le contraste (5,27), mais en Cormorant fin ils perdent leur or.
  D'où `--accent-display` `#9A7420`, au-dessus du seuil de 3:1 des grands textes. Choix de goût, à juger sur la capture.
- **Les cartes de bien ne changent pas** : photo, voile, badge et panneau de verre gardent leurs valeurs d'encre. Seule la bordure extérieure passe de crème/18 à `--border` (la crème serait invisible sur ivoire).
- **Le panneau de filtres** : fond `--surface`, liseré or/30, champ de recherche en `--bg` (en creux dans le panneau), bouton « Filtres » en contour. Aucun bouton or plein dans l'état fermé : « Appliquer » (or) est dans le popover.
- **Le pied de page encre** se pose franchement sous la page ivoire, son liseré or/20 suffit à la jonction : aucun fondu à dessiner.
- **Sans lien avec la palette** : en Cormorant, « 41 » et « 21h30 — 00h00 » s'affichent en chiffres elzéviriens (« 4 1 », « oohoo »). C'est le rendu actuel du site ; `lining-nums` les alignerait si ce n'est pas voulu.

**Non dessiné** : le popover de filtres ouvert (il n'a pas de trame dans la maquette non plus), les états chargement / vide / erreur, le mobile, les animations.


## Implémentation (22/11/2026)

- **Tailwind et CSS** (`app/globals.css`) : `:root` = Ivoire, `.dark` = lux (valeurs exactes de l'ancien `.theme-lux`, qui disparaît), jetons sémantiques du projet (`text-gold`, `text-meta`,
  `text-fg-2`, `text-subtle`, `text-danger-text`, `bg-danger` + `text-danger-foreground`, `text-success`, `bg-online`, `text-tone-red|blue|orange`, `bg-surface-warm`, `bg-surface-sunk`),
  halo de focus et ombre des menus qui suivent le mode. La variante `dark:` suit la classe `.dark`, élément compris : posée sur un élément, elle en fait un **îlot encre**.
- **Composants** : les 2 970 usages de `lux-*` (310 fichiers) sont passés aux jetons par une transformation outillée, qui prouve pour chaque règle que la valeur sombre du jeton est celle de la
  primitive remplacée. Les îlots (zones sur photo, navbar, pied de page, en-têtes de fiche) portent la classe `dark`. Le logo blanc sur la sidebar claire est inversé en encre.
- **Barre d'état et barre du navigateur** (`theme-color`, `apple-mobile-web-app-status-bar-style`) : **encre dans les deux modes**, pas ivoire en clair. Le haut de l'accueil (le hero) et le bas de chaque page
  du catalogue (le pied de page) sont sombres ; sur iPhone une barre ivoire passe pour du blanc et fait une bande claire. L'app installée sur l'écran d'accueil prend `black` (barre noire, texte blanc, la page commence
  dessous). Safari iOS teinte aussi sa barre du bas avec `theme-color` : elle est sombre elle aussi en mode clair.
- **Couleurs en dur** (vert émeraude, rouge, bleu, orange des états, verts « en ligne ») : devenues des jetons à deux valeurs. Restent volontairement en dur : le fond blanc d'un PDF et d'une page web
  affichés, la carte de Los Santos, les fonds noirs du recadrage et du lecteur de photos.
- **Vérifié** : en sombre, les captures des pages publiques (accueil, `/properties`, fiche d'un bien, `/decorators`, connexion ; bureau et mobile) sont **identiques au code d'origine** à 6 niveaux près (le
  bruit de décodage des images) ; les tests donnent les mêmes résultats qu'avant (aucun nouvel échec) ; `tsc` et `eslint` sont propres. En clair, ces pages ont été relues une à une.

## Référence des tableaux en mode clair

Le rendu du **journal d'audit** (`images/bo-journal-audit-ivoire-v4.png`) est la référence de tous les tableaux (`DataTable`) en clair, et le vrai code le reproduit :

| Élément | Rendu |
|---|---|
| Cadre | `--surface`, bordure `--border` (encre/12), rayon 16, fond de page `--bg` |
| En-tête | `--surface-sunk`, MAJUSCULES 11 px `--meta`, filet `--border` ; colonne triée en `--muted` avec sa flèche en `--accent-strong` |
| Lignes | 54 px, filet `--border-soft` (encre/8), survol or/8, ligne ouverte or/16 avec contour or/50 |
| Pastilles | catégorie : or/8 + bordure or/20 + texte `--accent-strong` ; neutre : bordure `--border` + `--muted` ; montant : or/16 + `--accent-strong` ; « Supprimé » : danger/12 + `--danger-text` ; « Restauré » : contour neutre |
| Médaillons d'action | or/16 + icône `--accent-strong` ; neutre : `--border-soft` + `--muted` ; suppression : danger/12 + `--danger` |
| Avatar sans photo | initiales `--accent-strong` sur or/16 |
| Cases | carré de 16 px, bordure encre/45 sur `--surface` ; cochée : fond `--accent`, coche `--accent-on` |
| Barre d'outils et pagination | champs, listes et boutons de 38 px (32 px en pagination) en `--surface` + `--border`, rayon 10 (8) ; période active en or/16 + `--accent-strong` ; icône désactivée `--text-disabled` |

## Suite prévue (après validation)

1. Si le rendu convainc, décliner les six autres trames du journal.
2. `/properties` montre déjà le catalogue (navbar, en-tête, filtres, cartes, pied de page). Restent à juger l'**accueil** (hero au bord franc, fondu de la Galerie) et la **fiche d'un
   bien** (prix en `--accent-display`, chips, visionneuse) : à décider.
3. Capture dans `maquette/images/` et section dans `decisions/bo-journal-audit.md` ; les décisions retenues ici passent dans `design-tokens-v4.md` (ou un `design-tokens-ivoire.md`).

## Décisions prises (22/11/2026)

L'utilisateur a demandé d'ajouter Ivoire au design system **en mode clair par défaut** et de garder le lux actuel **pour le sombre**, puis de mettre à jour Tailwind, le CSS et les composants. Les
quatre questions ci-dessous sont donc tranchées **sur mes recommandations**, faute d'avis contraire : sidebar claire (A) ; navbar, hero et pied de page en encre (îlots) ; thème sombre conservé en
`.dark` ; bronze `#7D5C0F`. Design system : `open-design/dynasty-8-lux/` (`tokens.css` à deux modes, `DESIGN.md`). Le détail de la migration du code est dans « Pour le code » ci-dessus.

## Questions ouvertes (avant la décision ci-dessus)

- **Sidebar** du back-office : claire (A, recommandée) ou encre (B) ?
- **Îlots encre** : la nav pastille, le hero et le pied de page restent-ils encre (recommandé : ils ancrent le luxe et gardent les valeurs de `tokens.css`), ou tout passe-t-il en ivoire (nav
  `rgba(241,237,228,.72)` à texte encre, pied de page en `--surface-sunk`) ? Les photos, elles, gardent leurs voiles sombres dans les deux cas.
- **Thème sombre** : conservé comme `.dark` (recommandé : la préférence de « Mon profil » garde un sens) ou supprimé ?
- **Le bronze `#7D5C0F`** est plus sombre et plus brun que l'or de la marque. Si le texte doré paraît trop terne, `#80600F` (5,00:1 sur le fond, 4,50 sur or/16) est la limite basse ;
  en dessous, le texte posé sur un fond doré passe sous 4,5:1.
