# Dynasty 8 Lux V4

> Category: Real Estate

Design system de **Dynasty 8**, agence immobilière d'un serveur GTA RP. L'application a deux faces :
le **catalogue public** (vitrine des biens, sans compte) et le **back-office** (BO, employés connectés :
biens, locations et ventes, clients, équipe, comptes, droits). Les deux partagent la même identité (de
l'or, du chaud, jamais de blanc ni de noir purs) en **trois thèmes** : **dynasty**, le thème **par
défaut de tout le site** (papier ivoire `#F1EDE4`, vert `#18713C`, jaune `#F2C335`, encre `#141412` : §13),
**Ivoire**, le mode clair d'origine (papier `#F1EDE4`, encre brune, or) et **lux**, le mode sombre (encre
presque noire, crème, or). Tout le contenu est en **français**.

Les valeurs exactes sont dans `tokens.css` : coller ses blocs `:root` (Ivoire), `.dark` (lux) **et**
`.dynasty` (dynasty, le dernier du fichier : il doit venir après les autres) dans chaque artefact et ne
référencer que `var(--…)`. Pour un artefact en dynasty, poser `data-theme="dynasty"` sur `<html>` ;
`data-theme="dark"` pour lux, rien pour Ivoire. **Les sections 1 à 12 décrivent Ivoire et lux** (leurs
couleurs sont celles du mode **sombre** sauf mention « en clair ») ; **le §13 donne tout ce qui change en
dynasty**. Le détail d'Ivoire (et ses contrastes calculés) est dans `maquette/palette-ivoire.md`, celui de
dynasty dans `maquette/palette-dynasty.md`.

## 1. Ambiance et principes

- **Luxe sobre.** On pense à une agence haut de gamme de Los Santos : papier chaud le jour, vitrine
  éclairée la nuit, laiton, cuir, verre fumé. Pas de néon, pas de dégradé arc-en-ciel, pas de blanc clinique.
- **Trois thèmes, une identité.** **dynasty** (par défaut, §13), **Ivoire** (clair) et **lux** (sombre) se
  choisissent dans le sélecteur de thème ou dans « Mon profil ». Jamais de blanc pur ni de noir pur : en clair le fond est
  l'ivoire `#F1EDE4` et le texte une encre brune `#1F1A14` ; en sombre le plus clair est le crème `--fg`,
  le plus sombre l'encre `--bg`.
- **Ivoire pour le papier, encre pour ce qui est posé sur une photo.** Voiles, badges, verre des cartes,
  texte sur image, navbar flottante et pied de page du catalogue gardent leurs valeurs sombres dans les
  deux modes (tokens fixes `--ink-*` / `--on-ink-*`) : un texte crème sur un voile d'encre est lisible
  quelle que soit l'image.
- **L'or est rare.** Un seul bouton or plein par écran (l'action principale : « Ajouter », « Publier le
  bien »). Partout ailleurs l'or passe en alpha : fond `/16` pour un état actif, bordure `/20` à `/40`,
  texte or pour l'élément sélectionné. **En clair l'or ne tient qu'en fond** (2,05:1 sur l'ivoire, illisible
  en texte) : le texte et les icônes dorés prennent `--accent-strong` (bronze `#7D5C0F`, 5,27:1), et le
  grand texte (≥ 24 px) `--accent-display` (`#9A7420`, 3,67:1). En sombre, `--accent-strong` est l'or.
- **Relief par la lumière, pas par l'ombre.** Bordures crème ou or en alpha, verre flou sur les photos.
  Trois ombres seulement dans tout le système (§6).
- **Photos en vedette.** Les biens et les personnes s'affichent en photo bord à bord, avec un voile
  d'encre en bas pour lire le texte posé dessus.

## 2. Palette et rôles

Un token, un rôle, **deux valeurs** : les mêmes noms servent dans les deux modes.

| Rôle | Token | Clair (Ivoire) | Sombre (lux) | Usage |
|---|---|---|---|---|
| Fond | `--bg` | `#F1EDE4` | `#0B0908` | fond de page |
| Surface | `--surface` | `#FBF9F4` | `#17130F` | cartes, champs, menus, fenêtres |
| Surface enfoncée | `--surface-sunk` | `#E8E2D5` | `#141210` | sidebar, en-tête de tableau, chips, squelettes |
| Surface chaude | `--surface-warm` | `#F5EFE0` | `#1C140A` | zone mise en avant (carte résumé) |
| Texte | `--fg` | `#1F1A14` | `#F2ECE1` | titres, noms, valeurs |
| Texte doux | `--fg-2` | `#4A4034` | `#D8CFC0` | descriptions, sous-titres |
| Secondaire | `--muted` | `#6A5F4E` | `#B4A891` | texte secondaire, icônes d'action, items de menu inactifs |
| Méta | `--meta` | `#71664F` | `#8E8471` | labels, compteurs, placeholders, fil d'Ariane |
| Désactivé | `--text-disabled` | `#A99F8B` | `#6E6555` | icône désactivée uniquement (jamais du texte à lire) |
| Accent (fond) | `--accent` | `#C9A24B` | `#C9A24B` | CTA plein, barre active, pastille, anneau de focus |
| Texte sur or | `--accent-on` | `#1F1A14` | `#0B0908` | l'encre, jamais le blanc |
| Or en texte | `--accent-strong` | `#7D5C0F` | `#C9A24B` | texte et icônes dorés : item actif, eyebrow, montant, lien |
| Or en grand texte | `--accent-display` | `#9A7420` | `#C9A24B` | titre, compteur, prix (≥ 24 px) |
| Alerte (fond, icône) | `--danger` | `#C2200E` | `#FF6A4D` | suppression, point d'alerte |
| Alerte (texte) | `--danger-text` | `#A91B0B` | `#FF8A70` | « Supprimé », valeur barrée, toast d'erreur |
| Neutre « indisponible » | `--lux-stone` | `#8C8676` | `#8C8676` | remplace l'or (en alpha) sur un élément indisponible ou masqué |

Contrastes **en clair** (sur `--bg`) : texte 14,8 · texte doux 8,7 · secondaire 5,35 · méta 4,84 ; bronze
5,27 · or en grand texte 3,67 · alerte 6,3 ; texte encre sur or 7,2 ; l'or seul 2,05, donc **jamais en
texte**. **En sombre** : crème 16,9 · texte doux 12,9 · secondaire 8,5 · méta 5,4, la teinte la plus sombre
autorisée pour un texte lisible. Sur `--surface-sunk` clair, le méta tombe à 4,38 : y mettre `--muted`.

**Les îlots encre** (identiques dans les deux modes) : fond `--ink` `#0B0908`, pied de page `--ink-deep`
`#0E0C0B`, surfaces `--ink-1` / `--ink-2` / `--ink-3`, texte `--on-ink` `#F2ECE1`, `--on-ink-2`,
`--on-ink-nav` `#C3B9A6` (liens de la navbar), `--on-ink-muted`, `--on-ink-dim`, or `--on-ink-gold`
`#E3C88E`, alerte `--on-ink-alert*` et `--ink-alert-strong`, bordure sur photo `--on-ink-border`.

## 3. Échelle d'alpha

Toute transparence prend une valeur de l'échelle **/8 /12 /16 /20 /25 /30 /40 /50 /65 /85**, rien d'autre.

| Couleur | Alpha | Usage |
|---|---|---|
| or | /8 | fond du bouton « retour en haut » |
| or | /12 | fond des chips d'attributs, bordure de squelette |
| or | **/16** | **fond d'état actif** : item de menu, onglet, pastille « Actif », médaillon d'initiales |
| or | /20 | bordure de la nav, du panneau de filtres, des filets |
| or | /30 | bordure du verre des cartes, des portraits |
| or | /40 | bordure des boutons ronds, prev/next, CTA secondaire ; couleur de `--lux-shadow-gold` |
| or | /50 | bordure des badges de statut, bordure de champ au focus |
| crème (clair : encre) | /8 | filets, séparateurs (`--border-soft`) |
| crème (clair : encre) | /12 | bordure standard du BO : cartes, champs, boutons contour (`--border`) |
| crème (clair : encre) | /20 | bordure forte (`--border-strong`) ; **sur photo** toujours crème /20 (`--on-ink-border`) |
| encre | /50 | voile sur la vidéo du hero |
| encre | **/65** | **verre** : nav, badges, pastilles posées sur une photo (`--lux-glass`) |
| encre | /85 | voile des panneaux de carte |

Sur une photo, toujours ces primitives en alpha, jamais les bordures aplaties du thème.

## 4. Typographie

- **Une seule famille : Geist** (Inter en repli), `--font-display` et `--font-body` ; Geist Mono pour un
  code, une clé ou un numéro de facture.
- Hiérarchie par la **graisse et la taille**, pas par la couleur : titres 700, noms et libellés de bouton
  600, texte 400–500.

| Rôle | Taille | Graisse | Couleur |
|---|---|---|---|
| Titre hero catalogue | 56–64 px, tracking −0,01em | 700 | `--fg` |
| Titre de section catalogue | 36–40 px | 700 | `--fg` |
| Eyebrow (au-dessus d'un titre) | 11–12 px, MAJUSCULES, tracking +0,16em | 600 | `--lux-gold-soft` |
| Titre de page BO | 27 px | 700 | `--fg` |
| Sous-titre de page BO | 13 px | 400 | `--muted` |
| Titre de section / nom sur fiche | 20 px | 700 | `--fg` |
| Nom sur carte | 14,5–15 px | 600 | `--fg` |
| Texte courant BO, boutons | 13 px | 500 (600 sur or) | `--fg` |
| Champs, fil d'Ariane, pagination | 12,5 px | 400–600 | `--meta` / `--fg` |
| Pastilles, méta | 10,5–11 px | 600 | selon l'état |
| Prix | 20 px | 800 | `--fg` |

## 5. Mise en page, espacements et rayons

- **BO à 1440 px** : sidebar de **256 px** (fond `--surface`, bordure droite `--border`), colonne principale
  de **1128 px** avec 28 px de marge (20 px en haut). Blocs empilés à **20 px** d'écart : en-tête, barre
  d'outils, liste, pagination.
- **En-tête BO** : fil d'Ariane (« Gestion de l'entreprise › Décorateurs », 12 px `--meta`, dernier niveau
  `--muted`), titre 27 px, sous-titre. Le fil d'Ariane commence par le groupe du menu.
- **Grilles** : 16 px d'écart. Cartes horizontales : 3 par ligne. Cartes portrait : 5 par ligne.
  Bento (fiche) : rangées qui alternent une carte `fill` et une carte de 280 px.
- **Catalogue** : nav verre flottante, hero plein écran, grilles de cartes de biens 313 × 400, sections
  espacées de `--section-y-desktop`.
- **Espacements** : multiples de 4 (`--space-*`) ; padding de carte 16–18 px, de fiche 28 px.
- **Rayons** — BO : champs, boutons, menus, onglets **10 px** ; cartes **14 px** ; cartes portrait
  **18 px** ; carte profil 16 px ; boutons de pagination 8 px. Catalogue : tag 2 px, champs et portraits
  6 px, cartes de biens 8 px. Tout ce qui est pastille, badge ou chip est en **pilule**.

## 6. Relief : bordures, ombres, verre, scrims

- **Bordure d'abord.** Une carte BO = fond `--surface` + bordure 1 px `--border`. Pas d'ombre au repos.
- **Trois ombres seulement** :
  - `--elev-raised` (nav verre flottante, menus ouverts) ;
  - `--lux-shadow-gold` (survol d'une carte portrait, bouton rond « Découvrir ») ;
  - `--lux-shadow-alert-glow` (point d'état RÉSERVÉ / LOUÉ).
- **En clair**, ces trois ombres sont brunes et plus douces (`rgba(58,42,16,…)`, jamais du noir) ;
  l'ombre du bouton or sur ivoire est `--lux-shadow-gold`, celle posée sur photo reste `--ink-shadow-gold`.
- **Focus** : bordure `--accent-strong` (en sombre or/50) + `--focus-ring` (halo or de 3 px : `/30` en
  clair, `/16` en sombre, car l'or/16 est invisible sur ivoire). Jamais d'anneau bleu.
- **Verre** sur photo : fond `--ink-glass` (fixe) + `backdrop-filter: blur(var(--lux-blur-sm))` + bordure
  or/30 (ou `--on-ink-border`). Nav et panneaux de carte : flou `--lux-blur-lg`. `--lux-glass` est le verre
  du **papier** du back-office (ivoire en clair, encre/65 en sombre), pas celui d'une photo.
- **Scrims** : tout texte posé sur une photo a un dégradé d'encre en dessous (`--lux-scrim-card` pour les
  biens, `--lux-scrim-portrait` pour les personnes, `--lux-scrim-unavailable` pour un bien indisponible).

## 7. Composants du back-office

- **Sidebar** : marque « D8 » (carré or 34 px, rayon 10) + « Dynasty 8 / Back-office » ; sections séparées
  par un filet `--border`. Groupes : Tableau de bord, Liens utiles, **Agence Immobilière** (Locations -
  Ventes, Biens disponibles, Clients), Trombinoscope | **Gestion de l'entreprise** (Biens, Biens
  d'exception, Galerie, Employés, Décorateurs, Charges), **Administration** (Comptes, Rôles & permissions,
  Journal d'audit). Item : 13 px 500 `--muted`, padding 9/10, rayon 10, icône lucide 16 px. **Actif** :
  fond or/16, texte or 600. Sous-items en retrait, reliés par un filet vertical. Pied : avatar + nom +
  rôle du compte.
- **Barre d'outils** (38 px de haut, gap 12) : recherche de 380 px (fond `--surface`, bordure `--border`,
  rayon 10, loupe 15 px `--muted`, placeholder 12,5 px `--meta`) ; menus de filtre de même hauteur (icône
  14 px, valeur 12,5 px 600, chevron) ; éventuel compteur en pastille or/16 ; à droite « Sélectionner »
  (contour) puis le **bouton or** d'ajout.
- **Boutons** : 38 px, rayon 10, 13 px. Or plein : fond `--accent`, texte `--accent-on` 600, icône `plus`.
  Contour : fond `--surface`, bordure `--border`, texte `--fg`. Danger : fond `--danger`, texte encre
  (fiche) ou contour `--danger` (barre de sélection).
- **Carte horizontale** (Clients, 365 × 93) : médaillon rond 52 px (fond or, initiales encre 16 px 600 ;
  inactif : fond bordure, initiales `--muted`), nom 14,5 px 600, pastille de statut à droite, lignes
  d'info 12,5 px `--muted` avec icône 12 px (téléphone, compteurs).
- **Carte portrait** (Trombinoscope, Décorateurs ; 3:4, rayon 18) : photo bord à bord, `--lux-scrim-portrait`,
  pastille verre en haut à gauche (rôle ou statut), nom 15 px 600 et téléphone en pastille verre (icône or)
  en bas. **Sans photo** : fond brun dégradé, médaillon 72 px (or/16, bordure or/40, initiales or doux) et
  « Photo non renseignée ». **Masqué / indisponible** : photo désaturée et assombrie, nom `--muted`,
  pastille en `--lux-stone`. **Survol** : bordure or + `--lux-shadow-gold`, téléphone en or plein, bouton
  rond de copie.
- **Pastille de statut** : pilule, padding 3–4 / 8–10, point de 5–6 px + texte 10,5 px 600. Positif / actif :
  fond or/16, texte et point or. Neutre / terminé : sans fond, bordure `--border`, `--muted`. Alerte : fond
  `--lux-alert-strong` /85, bordure `--lux-alert-soft` /40, texte `--lux-alert-text`, point `--danger`
  avec halo.
- **Onglets** : padding 9/16, rayon 10, 13 px, sans conteneur. Actif : fond or/16, texte or 600.
- **Tableau** (quand il faut trier ou masquer des colonnes) : en-tête `--meta` 12 px, lignes séparées par
  `--border-soft`, menu de ligne **« ⋮ » vertical** ; dans ce menu et dans toute barre d'actions, la
  **suppression vient toujours en dernier**.
- **Barre de sélection** : apparaît quand un élément est coché ; « N éléments sélectionnés » en or, actions
  à droite, suppression en dernier.
- **Pagination** : à gauche « Éléments par page » + liste ; à droite « Page 1 sur N » et quatre boutons
  32 × 32 (première, précédente, suivante, dernière).
- **Fenêtre** : une seule à la fois, fond `--surface`, bordure `--border`, rayon 14 ; en-tête avec icône dans
  un médaillon ou avatar, titre 20 px, description `--muted` ; boutons en bas à droite (Annuler en contour,
  action en or ou en danger).
- **Spinner** : un seul modèle, petit anneau 16 px qui tourne, dans le bouton avant le libellé.

## 8. Composants du catalogue public

- **Nav verre flottante** : pilule de 88 px, **îlot encre dans les deux modes** (fond `--ink-glass`, bordure
  or/20, flou `--lux-blur-lg`, `--elev-raised`) ; liens `--on-ink-nav`, lien actif en chip or/16 + bordure
  or/25. Sur une page sans hero, le verre encre/65 posé sur de l'ivoire donne un gris brun terne (liens à
  3,59:1) : la pastille y passe à **encre/94** (liens 9,2:1).
- **Hero** : vidéo ou photo plein écran sous `--lux-scrim-card` ; eyebrow or doux, titre 64 px, CTA or en
  pilule et bouton rond « Découvrir » (`--lux-shadow-gold`).
- **Carte de bien** (313 × 400, rayon 8) : photo + `--lux-scrim-card`, panneau verre en bas (fond `--ink-3`
  /85, bordure or/30, flou lg) avec nom, type, prix et bouton rond, **le tout en îlot encre dans les deux
  modes**. Seule la **bordure extérieure** suit le mode : crème/20 en sombre, `--border` en clair (le crème
  serait invisible sur ivoire). **Indisponible** : scrim indisponible, panneau `--ink-2` /85 et `--lux-stone`
  à la place de l'or, badge RÉSERVÉ / LOUÉ en haut.
- **Pied de page** : îlot encre `--ink-deep` dans les deux modes, liseré or/20 ; il se pose franchement sous
  la page, sans fondu.
- **Champs** : hauteur 44, rayon 6, fond `--surface`, bordure crème/12 ; focus or/50 + `--focus-ring`.

## 9. Mouvement et interactions

- Courbe unique **expo out** `--ease-standard` ; fondus et changements d'état en `--motion-base` (250 ms).
- Entrée de page en cascade : barre d'outils, puis la liste ; chaque carte entre par un fondu et un
  glissement de quelques pixels, décalé selon son rang. Un formulaire de fenêtre entre champ par champ.
- Survol : changement de bordure (crème → or) et apparition en fondu des actions ; jamais de grossissement
  brusque ni de rebond.
- `prefers-reduced-motion` : ne garder que les fondus.
- Le point d'alerte pulse (halo `--danger` /20) ; rien d'autre ne boucle.

## 10. Responsive

- **BO** : sous 1024 px, la sidebar se replie en icônes ; sous 768 px, elle est remplacée par une barre
  d'onglets en bas (mobile 390 px). Les grilles passent de 5 → 3 → 2 colonnes (portraits) et de 3 → 2 → 1
  (cartes horizontales). Le panneau de détail latéral n'existe qu'à partir de `sm`.
- **Catalogue** : marges `--container-gutter-*`, sections `--section-y-*`.
- Jamais de défilement horizontal de la page ; cibles tactiles de 44 px minimum sur mobile.

## 11. Contenu et ton

- **Français partout** : interface, libellés, toasts, textes d'état.
- Le nom d'une personne s'écrit toujours **« Prénom Nom »** (« Dominic Weston »), initiales « DW ».
- Téléphones au format du jeu : « 555-2148 ». Dates : « 19-09-2026 à 02:18 ».
- Rôles : Admin, Patron, Manageur, Employé. Le Patron et l'Admin ont une pastille or pleine avec une
  couronne.
- Phrases courtes et concrètes ; états vides avec une phrase d'explication et, si possible, l'action
  (« Aucun décorateur. Ajoutez le premier. »).

## 12. Guide pour l'agent

0. **Thème par défaut du site : dynasty.** Pour une trame de l'application, coller aussi `.dynasty` et poser
   `data-theme="dynasty"` sur `<html>` ; les règles propres à ce thème sont au §13 (elles priment sur les
   points 3 et 5 ci-dessous, écrits pour l'or).
1. Coller `:root` (Ivoire), `.dark` (lux) **et** `.dynasty` de `tokens.css` en tête du premier `<style>` ;
   aucune couleur en dur ailleurs. Sans attribut, l'artefact est Ivoire ; `data-theme="dark"` pour le sombre.
2. Fond `--bg`, texte `--fg`, cartes `--surface` + `--border`. Pas de blanc, pas de noir pur.
3. **Un seul bouton or plein par écran.** L'or ailleurs = alpha (/16 fond, /20–/40 bordure). Du **texte ou
   une icône dorés** = `--accent-strong` (jamais `--accent`, illisible en clair), du grand texte doré
   (≥ 24 px) = `--accent-display`. Le texte posé sur l'or est `--accent-on`.
4. Toute alpha prend une valeur de l'échelle du §3.
5. Texte sur photo = scrim + verre ; bordures sur photo en crème/20 ou or/30. Tout ce qui est posé sur une
   photo, la navbar flottante et le pied de page du catalogue utilisent les tokens **fixes** `--ink-*` /
   `--on-ink-*` (jamais `--bg` / `--fg`, qui basculent avec le mode).
6. Icônes : lucide, trait 2 px, 12–16 px, couleur `--muted` (or sur un élément actif ou sur verre).
7. Pastilles et badges en pilule ; champs et boutons BO à rayon 10 ; cartes à 14 (portrait 18).
8. Back-office : shell sidebar 256 + colonne 1128, en-tête fil d'Ariane / titre / sous-titre, barre
   d'outils, liste (cartes par défaut, tableau seulement s'il faut trier), pagination.
9. Menu de ligne « ⋮ » vertical ; la suppression est toujours la dernière action.
10. Textes en français, noms en « Prénom Nom ».

## 13. Thème dynasty (par défaut de tout le site)

Décidé le 23/11/2026 : variante C « Forêt » (`maquette/palette-dynasty.md`, `decisions/theme-dynasty.md`), **quatrième
choix du sélecteur** (Système, Clair, Sombre, Dynasty) et **thème par défaut** du catalogue et du back-office. Il garde le
papier d'Ivoire et change l'accent, l'encre, la teinte et les îlots. Bloc `.dynasty` de `tokens.css`.

### Ce qui change (le reste est celui d'Ivoire : fonds, `--fg-2`, `--muted`, `--meta`, alerte)

| Rôle | Token | Ivoire | dynasty | Usage |
|---|---|---|---|---|
| Texte | `--fg` | `#1F1A14` | `#141412` | l'encre neutre remplace le brun (15,79:1 sur `--bg`) |
| Accent (fond) | `--accent` | `#C9A24B` | **`#F2C335`** | **fond** du bouton plein, des cases cochées, de la pastille de compte |
| Texte sur accent | `--accent-on` | `#1F1A14` | `#141412` | libellé sur jaune (11,10:1) |
| Texte coloré | `--accent-strong` | `#7D5C0F` | **`#135F31`** | texte et petites icônes colorés (6,64:1 sur `--bg`) |
| Grand texte coloré | `--accent-display` | `#9A7420` | `#18713C` | titre, compteur (≥ 24 px, 5,19:1) |
| Bordure contour | `--accent-line` | `rgba(125,92,15,.60)` | `rgba(24,113,60,.78)` | bouton contour (3,45:1) |
| Bord d'un fond jaune | `--accent-edge` | — | `#A67C00` | 3,27:1 sur l'ivoire (seuil 3:1 des composants) |
| Teinte | `--tint` | `#C9A24B` | **`#18713C`** | couleur de l'échelle d'alpha : fonds `/8` à `/16`, filets `/20` à `/50` **décoratifs** (moins de 3:1) ; plein (`border-tint`, 5,19:1) pour l'état d'un élément sur une teinte |
| Anneau de focus | `--focus-ring` | `#C9A24B` à 30 % | `rgba(24,113,60,.78)` | anneau de 3 px des champs (3,45:1 ; le jaune à 60 % ne faisait que 1,2:1) ; sur un îlot, `--focus-ring-on-isle` (jaune) |
| Succès | `--success` | `#36632F` | `#18713C` | le vert de marque est le vert de succès |
| Avertissement | `--warn` | `#7D5C0F` | `#7A5B00` | ocre (5,41:1) : le jaune ne peut pas porter un texte d'avertissement |
| Îlot vert | `--isle` | — | `#18713C` | barre latérale du BO, navbar et pied de page du catalogue |
| Item actif d'un îlot | `--isle-deep` | — | `rgba(4,32,16,.38)` | ivoire dessus 8,79:1 ; pas de barre jaune à gauche (retirée le 23/11/2026) ; point jaune dans la navbar |
| Texte sur îlot vert | `--on-isle`, `-2`, `-3` | — | `#FBF9F4`, `#E4EDE0`, `#D9E6D5` | 5,76 · 5,05 · 4,68:1 (le dernier est le plus bas autorisé) |
| Encre des îlots | `--ink`, `--ink-1…3`, `--ink-deep` | `#0B0908` et dérivés | `#141412` | voile et verre sur photo, tuile du logo, barre d'actions, bandeau légal |
| Repères sur encre | `--on-ink-gold` | `#E3C88E` | `#F2C335` | point « Disponible », bouton rond (11,10:1) |

### Principes

1. **Le jaune est un fond.** Sur l'ivoire il ne fait que 1,42:1 : **ni texte, ni icône, ni bordure**. Toujours un aplat avec
   `--accent-on` dessus. Posé sur l'ivoire, il porte le bord `--accent-edge` ; sur un îlot vert (3,64:1) ou encre (11,10:1), aucun.
2. **Le vert fait deux métiers.** `--accent-display` / `--isle` (`#18713C`) pour les fonds, les icônes (≥ 3:1) et le grand texte ;
   `--accent-strong` (`#135F31`) pour tout texte courant et toute petite icône colorée (`#18713C` seul tombe à 4,16:1 sur sa propre
   teinte /16). **Sur un îlot vert**, le jaune ne sert qu'en forme ou en grand texte (3,64:1), jamais en petit texte.
3. **Un seul bouton plein par écran, en jaune** (« Espace membre » au catalogue, « Restaurer » dans la barre d'actions). Le reste :
   contour vert (`--accent-line`, texte `--accent-strong`) ou teinte.
4. **Les teintes sont vertes.** Fond actif, médaillon d'action, avatar sans photo, pastille de catégorie, période active, survol de
   ligne : `--lux-gold-N` (la même échelle `/8 /12 /16 /20 /30 /40 /50`, en vert). La **sélection** d'une ligne est jaune `/22`.
5. **Jamais la couleur seule.** Le rouge de suppression et le vert de marque ont la même clarté (0,125 et 0,123) : « Supprimé » et
   « Restauré » portent le texte **et une icône** ; l'item actif d'un îlot a un repère ; « Indisponible » garde le texte, la cloche et la
   photo en gris. Une case à cocher a une bordure encre/58 (4,43:1).

### Composants qui changent

- **Barre latérale du BO** : îlot vert opaque `--isle`, bordure `--isle-border` ; texte `--on-isle-2`, élément ouvert et nom
  `--on-isle`, sous-texte `--on-isle-3` ; item actif sur `--isle-deep`, sans barre jaune ; carte du compte en `rgba(4,32,16,.28)` ;
  **tuile du logo** `--ink` avec « D8 » jaune.
- **Navbar flottante du catalogue** : pastille **verte** opaque (plus de verre encre), liens `--on-isle-2`, lien actif en puce
  `--isle-deep` + point jaune ; **« Espace membre » est le seul bouton plein**, jaune, libellé encre.
- **Pied de page** : îlot vert ; horaires en jaune (grand texte seulement), texte `--on-isle-3` ; **bandeau légal en encre** avec le
  bouton « Haut de page » jaune à flèche encre.
- **Carte de bien** : voile et panneau de verre en encre `#141412` ; point « Disponible » jaune ; **bouton rond jaune, flèche encre**.
  Une carte indisponible garde sa cloche neutre (grise), sa photo grise et son badge rouge.
- **Barre d'actions flottante** : îlot encre, compteur crème, bouton plein jaune sans bord.
- **Champs et filtres** : bordure `--border-strong` ; bouton « Filtres » en contour vert ; focus = bordure `--accent-strong` + halo
  jaune `--focus-ring` (sur un îlot vert : anneau jaune).
- **Tableau** : survol de ligne `--lux-gold-8` (vert), ligne cochée jaune `/22` avec case jaune à bord ambre.

### Guide dynasty pour l'agent

- Jaune : fond uniquement, `--accent-on` dessus. Texte coloré : `--accent-strong`. Grand texte : `--accent-display`.
- Teinte (fond ou filet d'état) : `--lux-gold-N`, jamais `--accent` en alpha (ce serait jaune).
- Îlot : `--isle` et `--on-isle*` pour le vert, `--ink` et `--on-ink*` pour l'encre ; jamais `--bg` / `--fg` dans un îlot.
- Un seul bouton plein jaune par écran ; pas de surlignage jaune derrière un titre.
