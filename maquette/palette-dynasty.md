# Palette « Dynasty » — le thème vert, jaune et encre sur l'ivoire (variante C « Forêt »)

**Décidée le 23/11/2026** : l'utilisateur a demandé un **nouveau thème nommé « dynasty »**, qui reprend l'ivoire du mode clair (`palette-ivoire.md`) et y ajoute trois couleurs :
`#18713C` (vert), `#F2C335` (jaune) et `#141412` (encre). Trois variantes ont été dessinées sur la page du journal d'audit ; **la C « Forêt » est retenue**, A et B sont écartées. Dynasty devient le **quatrième choix du sélecteur** et le **thème par défaut de tout le site** (catalogue et back-office).
**Implémenté le 23/11/2026 dans le code** (branche `feat/theme-dynasty`) : jetons de `app/globals.css`, sélecteur et thème par défaut, migration des classes `primary/N`. **À faire** : les îlots verts (barre latérale, navbar, pied de page) et les boutons de la maquette, voir « Reste à faire » de `decisions/theme-dynasty.md`.

Les maquettes sont dans le projet Open Design « Dynasty 8 — Back-office » (voir « Aperçus »), les calculs de contraste sont des rapports WCAG calculés, pas estimés.

## Les quatre couleurs

| Couleur | Hex | Rôle | Remarque |
|---|---|---|---|
| **Ivoire** | `#F1EDE4` | fond de page (cartes `#FBF9F4`, zones enfoncées `#E8E2D5`) | inchangé : c'est la base d'Ivoire |
| **Vert** | `#18713C` | **îlots** (barre latérale, navbar, pied de page), icônes, grand texte (≥ 24 px) | 5,19:1 sur le fond ; ivoire dessus 5,76:1 |
| **Vert de texte** | `#135F31` | texte et petites icônes du contenu, bordure d'un bouton contour | **même teinte, plus profonde** : `#18713C` seul tombe à 4,16:1 sur sa propre teinte /16 ; `#135F31` fait 6,64:1 sur le fond et 5,32:1 sur vert/16 |
| **Jaune** | `#F2C335` | **fond** du bouton plein, des cases cochées, de la sélection ; repères | **jamais en texte ni en bordure sur l'ivoire** (1,42:1) ; encre dessus 11,10:1 |
| **Encre** | `#141412` | texte, bordures en alpha, libellé sur jaune, îlots sombres (voile et verre sur photo, logo, barre d'actions, bandeau légal) | remplace le brun `#1F1A14` : 15,79:1 sur le fond |

## Principes

1. **Le jaune est un fond.** Sur l'ivoire il ne se lit pas (1,42:1), donc ni texte, ni icône, ni bordure : toujours un aplat **avec l'encre dessus** (11,10:1). Un bouton jaune posé sur l'ivoire porte un
   **bord ambre `#A67C00`** (3,27:1, le seuil de 3:1 des composants d'interface) ; sur un îlot vert (3,64:1) ou encre (11,10:1) il n'en a pas besoin.
2. **Le vert fait deux métiers.** `#18713C` pour les fonds, les icônes (≥ 3:1) et le grand texte ; `#135F31` pour tout texte courant et toute petite icône colorée. Sur le vert, le texte est ivoire ou `#D9E6D5`
   (4,68:1) ; **le jaune n'y sert qu'en forme ou en grand texte** (3,64:1), jamais en petit texte.
3. **L'encre est l'îlot sombre.** Ce qui est posé sur une photo (voile, badge, panneau de verre), la barre d'actions flottante, la tuile du logo et le bandeau légal sont en `#141412`.
4. **Un seul bouton plein par page**, en jaune (« Espace membre » au catalogue, « Restaurer » dans la barre d'actions). Le reste est en contour vert ou en teinte.
5. **Les îlots verts remplacent la barre latérale sombre** : la sidebar du back-office, la navbar flottante et le pied de page du catalogue sont des aplats `#18713C`, sans flou.
6. **Jamais la couleur seule.** Le rouge de suppression (`#C2200E`, luminance 0,125) et le vert de marque (0,123) ont la même clarté : un daltonien ne les distingue pas. « Supprimé » porte donc **le texte et une icône**
   (corbeille), « Restauré » aussi ; l'élément actif de la navigation a un repère (barre jaune ou point) en plus de sa teinte ; « Indisponible » garde le texte, la cloche et la photo en gris.

## Jetons (variante C)

### Accent et teintes

| Token | Valeur | Usage |
|---|---|---|
| `--accent` | `#F2C335` | fond du bouton plein, des cases cochées, de la pastille de compte, du compteur |
| `--accent-on` | `#141412` | texte et icône sur jaune |
| `--accent-strong` | `#135F31` | texte et icônes colorés (6,64:1 sur le fond, 7,37:1 sur une carte, 6,01:1 sur une zone enfoncée) |
| `--accent-display` | `#18713C` | grand texte ≥ 24 px (« Biens », compteur) : 5,19:1 |
| `--accent-line` | `rgba(24,113,60,.78)` | bordure d'un bouton contour : 3,45:1 sur le fond, 3,70:1 sur une carte |
| `--accent-edge` | `#A67C00` | bord d'un fond jaune sur l'ivoire : 3,27:1 sur le fond, 3,63:1 sur une carte |
| `--accent-hover` / `--accent-active` | `#E0B532` / `#CEA72F` | survol et appui du bouton jaune (encre dessus ≥ 8:1) |
| `--lux-gold-8 … 50` (échelle d'alpha) | `rgba(24,113,60, .08 / .12 / .16 / .20 / .30 / .40 / .50)` | teintes : survol de ligne (.08), médaillon et avatar (.16), puce de période (.16) |
| sélection d'une ligne | `rgba(242,195,53,.22)` | ligne cochée ; la case cochée est jaune (méta dessus 4,85:1) |
| `--success` | `#18713C` | le vert de marque est aussi le vert de succès (plus de sauge à part) |
| `--warn` | `#7A5B00` | ocre, 5,41:1 sur le fond (le jaune ne peut pas porter un avertissement en texte) |

La **case à cocher** passe à une bordure encre/58 (4,43:1) : celle d'Ivoire (encre/45) ne fait que 2,85:1, sous le seuil de 3:1. Le **survol** d'une ligne est vert/8 (méta dessus 4,80:1).

### Bordures (relues le 23/11/2026)

Un filet vert **ne passe 3:1 qu'à partir de 71 % d'alpha** sur l'ivoire (68 % sur une carte). Il faut donc distinguer le décor de l'état :

| Bordure | Contraste sur l'ivoire | Rôle |
|---|---|---|
| `border-tint/16 … /40` (vert à 16-40 %) | 1,25 à 1,79:1 | **décor seulement** : cadre d'un panneau, d'une pastille ou d'une puce teintée, dont le fond, le texte et l'icône portent l'information. Même lisibilité que l'or à 20-40 % d'Ivoire |
| `border-line` (vert à 78 %) | 3,45:1 (3,70 sur une carte, 3,22 sur la zone enfoncée) | **bouton contour** et élément **choisi, actif ou ouvert** |
| `border-tint` plein (vert) | 5,19:1 | élément choisi, actif ou ouvert **sur une teinte** `bg-tint/16` (liste ouverte, étape faite, carte choisie, zone de dépôt) |
| `border-primary-edge` (ambre) | 3,27:1 | **bord d'un fond jaune seulement** : case cochée, interrupteur, rond d'un radio, pastille jaune |
| halo de focus `--focus-halo` (vert à 78 %) | 3,45:1 | anneau de 3 px des champs, des cartes-choix et des tuiles ; **le jaune à 60 % n'y faisait que 1,2:1**. Sur un îlot (vert ou encre) il reste jaune |

L'ambre sur une teinte verte jurait (liste « Filtres » ouverte : bord ambre autour d'un fond vert) : ces bords sont verts.

### Îlot vert (barre latérale du back-office, navbar et pied de page du catalogue)

| Élément | Valeur | Contraste sur `#18713C` |
|---|---|---|
| fond | `#18713C`, bordure `rgba(4,32,16,.35)` | — |
| texte courant, liens | `#E4EDE0` | 5,05:1 |
| élément ouvert, nom | `#FBF9F4` | 5,76:1 |
| sous-texte (« Back-office », rôle) | `#D9E6D5` | 4,68:1 |
| item actif | fond `rgba(4,32,16,.38)` (= `#10522B`), texte `#FBF9F4`, **sans barre jaune** (retirée le 23/11/2026 à la demande de l'utilisateur ; le point jaune reste dans la navbar) | texte 8,79:1 ; l'item actif se distingue par son fond foncé et son texte en gras |
| carte du compte (pied) | fond `rgba(4,32,16,.28)` | nom 7,85:1, rôle 6,39:1 |
| tuile du logo | fond `#141412`, « D8 » jaune | jaune sur encre 11,10:1 ; forme encre/vert 3,04:1 |
| filets | `rgba(251,249,244,.22)` (séparateur), `.30` (guide des sous-menus) | décoratif |

### Barre d'actions flottante (« Restaurer »)

Îlot encre `#141412` : compteur `#F2ECE1` (15,69:1), croix `#B9B4A8` (8,92:1), bouton **jaune** sans bord (11,10:1 sur la barre).

## Back-office, zone par zone (variante C)

| Zone | Rendu |
|---|---|
| Barre latérale | îlot vert (tableau ci-dessus), logo en tuile encre |
| Fond, cartes, tableau | ivoire ; en-tête de tableau `--surface-sunk` ; texte `#141412` |
| Médaillon d'action, avatar sans photo, pastille de catégorie, montant | teinte verte (.16 / .08), icône `#18713C` (4,58:1 sur la teinte), texte `#135F31` |
| Période active, bouton à bascule | teinte verte/16 + `#135F31` ; compteur d'un bouton à bascule : pastille jaune, encre dessus |
| Suppression | rouge inchangé (`--danger`, `--danger-text`) + icône corbeille |
| Sélection | ligne jaune/22, case jaune à bord ambre, barre d'actions encre |

## Catalogue public, zone par zone (variante C, `/properties`)

| Zone | Rendu |
|---|---|
| Navbar flottante | pastille **verte** opaque (plus de verre encre), liens `#E4EDE0`, lien actif en puce foncée + point jaune ; **« Espace membre » : le seul bouton plein, jaune**, libellé encre |
| En-tête | eyebrow en `#135F31`, « Tous nos » en encre, « Biens » et le compteur en `#18713C` italique / fin (grand texte), sans surlignage |
| Panneau de filtres | `--surface`, champ en `--bg`, bouton « Filtres » **contour vert** (`--accent-line`, texte `#135F31`) |
| Carte de bien | voile et panneau de verre en encre ; point « Disponible » jaune ; **bouton rond jaune, flèche encre** ; carte indisponible : photo en gris, badge rouge, **cloche neutre** |
| Pied de liste | texte `--meta` (4,84:1), filets verts |
| Pied de page | îlot **vert**, horaires en jaune (44 px, grand texte 3,64:1), logo, texte `#D9E6D5` ; **bandeau légal en encre** avec le bouton « Haut de page » **jaune, flèche encre** |

## Ajustements décidés en cours de route (23/11/2026)

- **Bouton « Haut de page »** : fond jaune plein, flèche encre (encre sur jaune 11,10:1 ; jaune sur le bandeau encre 11,10:1). Un disque d'encre cerné de jaune a été essayé et refusé ; le style de départ
  (fond jaune translucide, fin liseré) a été remplacé, à la demande, par le fond plein.
- **Boutons ronds des cartes disponibles** : même style que « Haut de page ». Les boutons **cloche des cartes indisponibles** restent neutres (gris).
- **Surlignage jaune derrière « Biens »** : essayé puis **supprimé**. Il ne reste aucun jaune sur l'ivoire hors d'un bouton.
- **Barre jaune à gauche de l'item actif de la barre latérale** : **supprimée** (demande du 23/11/2026, après l'avoir vue dans l'application). L'item actif garde sa pastille vert foncé et son gras.
- **Sélecteur de thème dans la barre du haut du back-office** (23/11/2026, **dessiné avant le code** à la demande de l'utilisateur) : un bouton à l'icône du thème choisi (palette pour Dynasty), à droite de la barre, **centré verticalement sur le titre** (`journal-audit-dynasty-foret.html`) ; **la cloche de la maquette est retirée** (elle n'existe pas dans l'application) ; ouvert (`journal-audit-dynasty-foret-theme.html`), il prend le fond vert/16 et un bord vert plein, et sa liste propose Système, Clair, Sombre, Dynasty, avec une coche sur le thème choisi. Capture : `maquette/images/bo-journal-audit-dynasty-foret-theme-v4.png`. **Implémenté le 23/11/2026** (`ThemeSelect` dans `dashboard-topbar.tsx`) ; mobile : à gauche du menu hamburger.

## Variantes écartées (même page, mêmes données)

| | Barre latérale | Ce qui mène | Capture |
|---|---|---|---|
| **A · Prairie** | ivoire | le **vert** (bouton, logo, cases) ; le jaune marque l'argent, le survol et le compteur ; barre d'actions encre à bouton vert | `images/bo-journal-audit-dynasty-prairie-v4.png` |
| **B · Soleil** | **noire** `#141412` | le **jaune** (bouton, logo, repère actif) ; le vert devient texte et icônes ; teintes jaunes, bord ambre sur tout fond jaune | `images/bo-journal-audit-dynasty-soleil-v4.png` |
| **C · Forêt** (retenue) | **verte** `#18713C` | le jaune porte le bouton plein et la sélection ; teintes vertes ; logo et barre d'actions en encre | `images/bo-journal-audit-dynasty-foret-v4.png` |

La raison du choix de C n'est pas consignée (décision de l'utilisateur).

## Bloc CSS (variante C)

Chargé après `tokens.css` et `tokens-ivoire.css` dans Open Design (`theme-dynasty-commun.css` puis `theme-dynasty-foret.css`). Ne redéfinit que les couleurs ; typographie, espacements et rayons restent ceux de `tokens.css`.

```css
:root {
  /* Marque */
  --green: #18713C;             /* îlots, icônes, grand texte */
  --yellow: #F2C335;            /* fonds uniquement */
  --ink: #141412;               /* texte, îlots sombres */
  --amber: #A67C00;             /* bord d'un fond jaune sur l'ivoire */

  /* Texte et bordures : l'encre #141412 remplace le brun */
  --fg: #141412;
  --border: rgba(20, 20, 18, 0.12);
  --border-soft: rgba(20, 20, 18, 0.08);
  --border-strong: rgba(20, 20, 18, 0.20);
  --elev-raised: 0 14px 40px -12px rgba(20, 20, 18, 0.28);
  --on-ink: #F2ECE1;
  --on-ink-muted: #B9B4A8;

  /* Accent */
  --accent: #F2C335;
  --accent-on: #141412;
  --accent-strong: #135F31;
  --accent-display: #18713C;
  --accent-line: rgba(24, 113, 60, 0.78);
  --accent-edge: #A67C00;
  --accent-hover: #E0B532;
  --accent-active: #CEA72F;
  --shadow-gold: 0 8px 26px -6px rgba(166, 124, 0, 0.35);
  --focus-ring: 0 0 0 3px rgba(242, 195, 53, 0.60);

  /* Sémantique */
  --success: #18713C;
  --warn: #7A5B00;

  /* Échelle d'alpha (nommée « or » dans les trames, elle porte ici la teinte verte) */
  --lux-gold-8: rgba(24, 113, 60, 0.08);
  --lux-gold-12: rgba(24, 113, 60, 0.12);
  --lux-gold-16: rgba(24, 113, 60, 0.16);
  --lux-gold-20: rgba(24, 113, 60, 0.20);
  --lux-gold-30: rgba(24, 113, 60, 0.30);
  --lux-gold-40: rgba(24, 113, 60, 0.40);
  --lux-gold-50: rgba(24, 113, 60, 0.50);
}
```

## Aperçus (projet Open Design « Dynasty 8 — Back-office », 23/11/2026)

Les sources HTML et CSS restent dans le projet ; le dépôt garde les captures et cette fiche.

| Fichier Open Design | Rôle | Capture (`maquette/images/`) |
|---|---|---|
| `journal-audit-dynasty-foret.html` | liste du journal d'audit, variante C, avec 4 lignes cochées et la barre d'actions | `bo-journal-audit-dynasty-foret-v4.png` |
| `journal-audit-dynasty-prairie.html`, `journal-audit-dynasty-soleil.html` | variantes A et B (écartées) | `bo-journal-audit-dynasty-prairie-v4.png`, `bo-journal-audit-dynasty-soleil-v4.png` |
| `catalogue-biens-dynasty-foret.html` + `catalogue-biens-dynasty-foret.css` | `/properties` du catalogue, variante C | `catalogue-biens-dynasty-foret-v4.png` |
| `theme-dynasty-commun.css`, `theme-dynasty-foret.css` (et `-prairie`, `-soleil`) | les jetons et les écarts de chaque variante (le commun contient aussi le ruban de présentation, qui n'existe pas dans l'app) | — |

Les pages du journal portent un **ruban** de présentation (lettre, nom, quatre pastilles de couleur avec leur contraste) qui ne fait pas partie de l'interface. Elles partent de `journal-audit-ivoire.html`, avec trois écarts de
contenu : les deux lignes restaurables sont cochées et la barre d'actions est affichée, la case d'en-tête est partielle, et les étiquettes « Supprimé » / « Restauré » portent une icône.
Rendu vérifié dans un navigateur à 1440 px.

**Non dessiné** : le menu « Filtres » ouvert (« Appliquer » serait le bouton jaune), les états chargement / vide / erreur, le mobile, les survols et les anneaux de focus (déclarés dans le CSS, invisibles sur une trame
statique), l'accueil, la fiche d'un bien, `/decorators`, la connexion, et les six autres trames du journal.

## Pour le code (à cadrer avant tout code)

Dynasty devient le **quatrième choix du sélecteur** (Système, Clair, Sombre, Dynasty) et le **thème par défaut de tout le site** (décidé le 23/11/2026) ; Clair (Ivoire) et Sombre (lux) restent des choix. Aujourd'hui `ThemeProvider` (`components/theme-provider.tsx`, `next-themes`, `attribute="class"`, `defaultTheme="system"`)
connaît deux classes, `:root` (Ivoire) et `.dark` (lux), et `ThemeSelect` propose Système / Clair / Sombre. La migration d'Ivoire (PR #65) a déjà mis les composants sur des **jetons sémantiques** : l'essentiel du travail est donc
une **troisième série de valeurs**, pas une réécriture des classes. À décider au cadrage : voir « Points ouverts » de `decisions/theme-dynasty.md`.

Correspondance proposée avec les variables shadcn (à vérifier au cadrage) :

| Variable | Valeur |
|---|---|
| `--background` / `--foreground` | `#F1EDE4` / `#141412` |
| `--card`, `--popover` | `#FBF9F4` |
| `--primary` / `--primary-foreground` | `#F2C335` / `#141412` |
| `--secondary`, `--muted` | `#E8E2D5` |
| `--muted-foreground` | `#6A5F4E` |
| `--accent` (fond de survol) / `--accent-foreground` | vert/16 aplati sur le fond `#CED9C9` / `#135F31` |
| `--destructive` | `#C2200E` |
| `--border`, `--input` | `rgb(20 20 18 / 12%)` |
| `--ring` | `#135F31` (6,64:1 sur l'ivoire ; sur un îlot vert, un anneau jaune, 3,64:1) |
| `--focus-halo` | `rgb(24 113 60 / 78%)` (3,45:1 ; jaune 60 % sur un îlot) |
| `--sidebar` / `--sidebar-foreground` | `#18713C` / `#E4EDE0` |
| `--sidebar-primary` / `-primary-foreground` | `#F2C335` / `#141412` |
| `--sidebar-accent` / `-accent-foreground` | `rgb(4 32 16 / 38%)` / `#FBF9F4` |
| `--sidebar-border` | `rgb(4 32 16 / 35%)` |
| `--gold` (texte doré) / `--gold-display` | `#135F31` / `#18713C` |
| `--success` | `#18713C` |

Le piège d'Ivoire reste : le `--accent` de shadcn (fond de survol) n'est **pas** le `--accent` de ces tokens (le jaune).
