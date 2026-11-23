# Thème « dynasty » : ivoire, vert, jaune et encre

**Statut** : décidé le 23/11/2026 (variante C « Forêt » ; **quatrième choix du sélecteur et thème par défaut de tout le site**) ; **jetons, sélecteur, défaut et îlots verts en place** (branche `feat/theme-dynasty`, depuis `dev`, pas encore fusionnée) ; **bordures relues le 23/11/2026** ; **recette du back-office et quelques halos or à faire**
**Date** : 2026-11-23 (mis à jour le 23/11/2026 : implémentation des jetons et du sélecteur)
**Code** : `app/globals.css` (`.dynasty`, `.dynasty .dark`, `.dynasty .isle`, jetons `tint` / `line` / `primary-edge` / `isle*`), `constants/theme.ts`, `components/theme-provider.tsx` (`next-themes`),
`components/shared/ThemeSelect/theme-select.tsx`, `app/(private)/profil/components/preferences/theme-card.tsx` ; `components/ui/animated-sidebar.tsx`, `components/shared/DashboardLayout/`, `app/(public)/catalog/components/` (navbar, pied de page, boutons ronds) ; à venir : `core/pwa.ts` et le `viewport` de `app/layout.tsx` (barre d'état)
**Spec complète** : [`maquette/palette-dynasty.md`](../maquette/palette-dynasty.md) (jetons, contrastes, zones, bloc CSS) ; captures dans `maquette/images/`

## Décision

- **Un nouveau thème, nommé « dynasty »**. Il reprend le fond **ivoire** `#F1EDE4` et y ajoute trois couleurs données par l'utilisateur : le vert **`#18713C`**, le jaune **`#F2C335`** et l'encre **`#141412`**.
- **Sa place** (décidé le 23/11/2026) : il devient le **quatrième choix du sélecteur** (Système, Clair, Sombre, **Dynasty**) et **remplace le thème par défaut de tout le site**, catalogue public et back-office. Aujourd'hui le
  défaut est « Système » (`defaultTheme="system"`) : un visiteur qui n'a rien choisi verra dynasty. Clair (Ivoire) et Sombre (lux) **restent des choix** du sélecteur.
- **La variante C « Forêt » est retenue** (A « Prairie » et B « Soleil » sont écartées) :
  - **îlots verts** `#18713C` : la barre latérale du back-office, la navbar flottante et le pied de page du catalogue (aplats opaques) ;
  - **le jaune porte le bouton plein** (un seul par page : « Espace membre » au catalogue, « Restaurer » dans la barre d'actions) **et la sélection** ; il est toujours un fond, avec l'encre dessus ;
  - **l'encre `#141412`** remplace le brun : texte, bordures en alpha, voile et verre sur photo, tuile du logo, barre d'actions flottante, bandeau légal du pied de page ;
  - les teintes du contenu (médaillons, avatars, pastilles, période active, survol) sont **vertes** ; le texte et les petites icônes colorés sont en vert profond **`#135F31`**.
- **Ajustements de la maquette** (23/11/2026) :
  - « Haut de page » : fond jaune plein, flèche encre ;
  - boutons ronds des cartes disponibles : même style ; les cloches des cartes indisponibles restent grises ;
  - pas de surlignage jaune derrière « Biens ».
- Les valeurs du thème Sombre (lux) et du thème Clair (Ivoire) **ne changent pas** ; seul leur statut de thème par défaut passe à dynasty.

## Pourquoi

Les contraintes de lisibilité, mesurées (rapports WCAG calculés), ont dicté le partage des rôles :

- **Le jaune ne se lit pas sur l'ivoire** (1,42:1) : ni texte, ni icône, ni bordure ; il ne sert qu'en fond, avec l'encre dessus (11,10:1). Un bouton jaune sur l'ivoire porte un bord ambre `#A67C00` (3,27:1).
- **Le vert de marque `#18713C` tient en texte sur l'ivoire (5,19:1) mais pas sur sa propre teinte** (4,16:1 sur vert/16) : d'où le vert de texte `#135F31` (6,64:1 sur le fond, 5,32:1 sur vert/16).
- **Sur un îlot vert, le jaune ne fait que 3,64:1** : forme ou grand texte seulement (les horaires du pied de page, 44 px) ; les petits textes y sont ivoire (5,76:1) ou `#D9E6D5` (4,68:1).
- **Le rouge de suppression et le vert de marque ont la même clarté** (0,125 et 0,123) : un daltonien ne les distingue pas. D'où le texte et une icône sur les étiquettes d'état, et un point sur le lien actif de la navbar (la barre jaune de la barre latérale a été retirée le 23/11/2026, l'item actif y reste distingué par son fond foncé et son gras).

La raison du choix de C plutôt que de A ou B n'est pas consignée (décision de l'utilisateur).

## Règles

1. **Jamais de jaune en texte, en icône ni en bordure sur l'ivoire.** Fond uniquement, `--accent-on` (encre) dessus.
2. **Texte coloré = `#135F31`** ; `#18713C` pour les fonds, les icônes (≥ 3:1) et le grand texte (≥ 24 px).
3. **Sur un îlot vert** : texte ivoire `#FBF9F4`, `#E4EDE0` ou `#D9E6D5` ; jaune en forme ou en grand texte seulement.
4. **Un seul bouton plein jaune par page.** Sur l'ivoire il a le bord ambre `--accent-edge` ; sur un îlot vert ou encre, aucun bord.
5. **Ce qui est posé sur une photo** garde un voile et un verre d'encre `#141412` dans tous les thèmes (îlots encre, comme aujourd'hui avec la classe `dark`).
6. **Une information n'est jamais portée par la couleur seule** : texte et icône sur « Supprimé » et « Restauré », pastille foncée et gras sur l'item actif (la barre jaune a été retirée), texte et cloche sur « Indisponible ».
7. **Case à cocher** : bordure encre/58 (4,43:1), pas encre/45 (2,85:1, sous le seuil de 3:1).
8. **Bordures** (relues le 23/11/2026) : un filet vert à 16-40 % (`border-tint/N`) est du **décor** (1,25 à 1,79:1) et ne porte jamais un état ; un bouton contour ou un élément choisi, actif ou ouvert prend `border-line` (3,45:1) ou `border-tint` plein (5,19:1) ; `border-primary-edge` (ambre) n'entoure qu'un fond jaune ; le halo de focus est vert (3,45:1).
9. Un composant n'écrit que des **jetons sémantiques** (`convention-code.md`, règles 21 et 22) : le thème dynasty n'ajoute aucune exception.

## Où dans le code

**Implémenté le 23/11/2026** (branche `feat/theme-dynasty`, un commit par couche) :

| Couche | Contenu |
|---|---|
| Design system | `maquette/open-design/dynasty-8-lux/` : bloc `.dynasty` de `tokens.css` (le **dernier** du fichier), section 13 de `DESIGN.md`, manifeste |
| Jetons | `app/globals.css` : `.dynasty` (surcharge d'Ivoire), `.dynasty .dark` (îlot encre : encre `#141412` et jaune), `.dynasty .isle` (îlot vert : redéfinit les jetons sémantiques du sous-arbre), variante `dynasty:`, jetons Tailwind `tint`, `line`, `primary-edge`, `isle`, `isle-deep`, `isle-border`, `isle-line`, `on-isle`, `on-isle-2`, `on-isle-3`. Dans Ivoire et lux ils valent exactement ce que valaient `primary/N`, l'or à 50 % et l'îlot encre |
| Migration des classes | 140 fichiers, outillée : `bg\|from\|via\|to-primary/N` (N ≤ 40) et `border-primary/N` (16 à 40) → `tint/N` (279) ; `border-primary/50` → `border-line` (49) ; `border-primary` plein → `border-primary-edge` (49) ; `text-primary` plein → `text-gold` (2). Rendu identique en Clair et en Sombre (valeurs calculées vérifiées dans un navigateur) |
| Sélecteur | `THEME_OPTIONS` à quatre choix (rang 4, libellé « Dynasty », icône palette), `THEME_NAMES`, `DEFAULT_THEME = "dynasty"` ; `ThemeProvider` : `themes` et `defaultTheme` ; carte « Apparence » de « Mon profil » |
| Touche D | bascule vers le sombre puis **revient au thème d'où l'on est parti** (dynasty par défaut), au lieu de clair ↔ sombre ; ne plante plus sur un événement sans `key` (saisie automatique du navigateur) |
| Îlots verts (23/11/2026) | **Barre latérale** du back-office : classe `isle` sur le panneau du bureau et sur le tiroir mobile (`animated-sidebar.tsx`), item actif sur une pastille foncée, **sans barre jaune à gauche** (retirée le 23/11/2026 à la demande de l'utilisateur), sous-item actif en ivoire sur la pastille foncée avec son rail jaune, carte du compte en vert foncé, logo sans l'inversion de la barre claire. **Catalogue** : navbar du bureau et barre du haut mobile en îlot vert opaque (lien actif en puce foncée + point jaune, « Espace membre » seul bouton plein, jaune), pied de page en bloc vert avec horaires jaunes et **bandeau légal en encre** (`bg-ink`), boutons ronds jaunes à flèche encre (`ArrowButton` : « Haut de page » et flèches du carrousel, bouton d'une carte disponible). Tout est réservé au thème par la variante `dynasty:` : Clair et Sombre ne changent pas |
| Bordures (23/11/2026) | **18 fichiers** : `border-primary-edge` posé sur une teinte ou sans fond jaune → **`border-tint`** (liste « Filtres » ouverte ×8, étape faite ×2, carte-choix choisie, ligne et choix de catégorie choisis, bien d'exception choisi, zone de dépôt ×2, tuile de couverture, vignette courante de la fiche, survol des cartes du trombinoscope et des décorateurs, champ de capacité du coffre) ; le glissé d'une ligne de catégorie mélangeait `var(--primary)` (jaune) au lieu de `var(--tint)` ; **`--focus-halo` de `.dynasty`** : jaune 60 % (1,2:1) → vert 78 % (3,45:1). `primary-edge` ne reste que sur des fonds `bg-primary` (cases, interrupteur, rond d'un radio, pastille). Clair et Sombre : valeurs identiques (`--tint` = `--primary-edge` = l'or) |
| Alerte d'erreur (23/11/2026) | `ServerErrorAlert` (`components/shared/Inputs/`) : en **Clair et en dynasty**, fond **plein** `bg-danger` (`#C2200E`), texte et icône `text-danger-foreground` (`#FFF1ED`, 5,43:1), sans transparence ; en **Sombre**, la teinte de corail à 16 % d'origine (`dark:`). Avant, le texte crème sur une teinte rouge à 16 % ne se lisait pas sur l'ivoire, ni en Clair ni en dynasty (demandé par l'utilisateur sur la capture « Trop de tentatives ») |
| Menu du compte (23/11/2026) | Entrée **« Apparence »** dans le menu déroulant du compte (carte de la barre latérale et avatar mobile), entre « Mon profil » et « Se déconnecter » : l'icône suit le thème choisi (`THEME_ICONS`, palette pour Dynasty) ; un clic ouvre une **fenêtre** (`ThemeModal`, par `useModalController`) avec la liste des quatre thèmes et **« Appliquer »** en pleine largeur (sans phrase d'explication sous la liste) : le thème ne change qu'à ce clic (la liste seule ne change rien), puis la fenêtre se ferme. Fichiers : `components/shared/ThemeSelect/{theme-menu-item,theme-modal,theme-icons}.tsx`, textes dans `constants/theme.ts` (`THEME.menu`, `THEME.modal`, `THEME.hints`, ce dernier réservé à « Mon profil › Apparence »). Demandé directement en code, **non dessiné dans Open Design** |
| Pastille de statut (23/11/2026) | Badge de statut des locations et ventes (`StatusBadge`, `sales-locations/components/table/transaction-cells.tsx`, utilisé par le tableau et la liste du formulaire) : **en dynasty le point « En cours » prend la couleur du texte** (vert, `dynasty:bg-current` ; le jaune de `bg-primary` ne s'y lisait pas) ; Clair et Sombre gardent le point or. Les autres statuts ont déjà un point de la couleur de leur mot, et les badges de la fiche client (`client-badges`, `contract-card`) utilisent `bg-current` : rien à changer. **À regarder** : le point « en ligne » de `PropertyStatusBadge` (`components/shared/Properties/`, texte encre, point `bg-primary` donc jaune sur fond ivoire à 85 %) |
| Documents | `CLAUDE.md` (section « Design »), `.claude/rules/convention-code.md` (règles 21 et 22 : plus de `primary/N` pour une teinte) |

**Vérifié** : `tsc` propre ; `eslint` sans nouvelle alerte ; toute la suite de tests donne les mêmes échecs qu'avant sur `dev` (91 sur 6 302, aucun nouveau) ; dans un navigateur, sans choix enregistré `<html>` porte la classe `dynasty`
(`color-scheme: light`), un choix Clair ou Sombre déjà enregistré est conservé et ses jetons valent ceux d'avant ; `/connexion` et `/properties` s'affichent en dynasty (« Se connecter » est le seul bouton plein, jaune).

La maquette est dans le projet Open Design « Dynasty 8 — Back-office » (sources HTML et CSS) ; le dépôt garde :

| Fichier | Contenu |
|---|---|
| `maquette/palette-dynasty.md` | la spec : couleurs, principes, jetons, îlot vert, zones du back-office et du catalogue, variantes écartées, bloc CSS, correspondance avec les variables shadcn |
| `maquette/images/bo-journal-audit-dynasty-foret-v4.png` | liste du journal d'audit, variante C (4 lignes cochées, barre d'actions) |
| `maquette/images/catalogue-biens-dynasty-foret-v4.png` | `/properties` du catalogue, variante C |
| `maquette/images/bo-journal-audit-dynasty-prairie-v4.png`, `…-soleil-v4.png` | variantes A et B, écartées |

Fichiers Open Design : `journal-audit-dynasty-{foret,prairie,soleil}.html`, `catalogue-biens-dynasty-foret.html` / `.css`, `theme-dynasty-{commun,foret,prairie,soleil}.css`.

## Reste à faire (code)

Fait le 23/11/2026 : les trois îlots verts (barre latérale, navbar, pied de page) et les boutons de la maquette (« Espace membre », « Haut de page », boutons ronds des cartes, cloche grise d'un bien indisponible, bandeau légal en encre).
Vérifié dans un navigateur sur `/`, `/properties` (bureau et mobile) et, faute de compte du back-office en local, sur **la vraie coque du back-office montée avec un faux utilisateur** dans une page d'essai supprimée ensuite.

1. **Écart avec la maquette : le logo de la barre latérale.** La maquette dessine une tuile d'encre portant « D8 » en jaune ; l'application affiche l'image `public/logo.png` (blanc et jaune), que j'ai gardée telle quelle sur le vert (le filtre d'inversion de la barre claire est coupé en dynasty). À confirmer.
2. **Recette du back-office avec un compte réel** (aucun compte QA n'existe en local) : tableaux, fenêtres, formulaires, menus, listes déroulantes et toasts n'ont pas été vus en dynasty. Les fenêtres et menus s'ouvrent dans un portail : ils suivent le thème de la page, pas un îlot.
3. **Bordures `border-tint` et `border-line`** : **relues le 23/11/2026**. `border-line` (3,45:1) est bon partout ; la soixantaine de `border-tint/16 … /40` sont du décor autour d'une teinte (le fond, le texte et l'icône portent l'information) et restent ; ce qui portait un état en ambre ou en jaune est passé au vert (voir le tableau ci-dessus). **Reste, sans changement décidé** : les contours des champs (`border-foreground/12`, 1,28:1 en dynasty, comme en Ivoire et en lux) ne passent pas 3:1, ce qui est un choix du design de départ et non du thème ; les boutons « Ajouter » en pointillé et les boutons secondaires à `border-tint/40` (`gallery-categories-panel`, `property-form`, `property-not-found`) pourraient prendre `border-line` comme les autres contours, mais le texte les identifie. Le contour d'un champ à 3:1 serait une décision pour les trois thèmes.
4. **Halos et dégradés d'or restants** : 10 `shadow-lux-gold` (halo or fixe : cartes du back-office, hero), le dégradé d'or de `/connexion`, l'anneau du bouton « Découvrir » du hero. Reste de `primary` : 80 `bg-primary` pleins (jaune : voulu), 1 `bg-primary/50` (les barres secondaires du top des vendeurs), 1 `/60` (barre « moyen » de la force du mot de passe) et 1 `/80` (le survol de `button.tsx`) : des fonds, laissés jaunes. Les filets de l'en-tête (`eyebrow.tsx`) et le trait entre deux étapes faites sont passés à `bg-tint/50` le 23/11/2026.
5. ~~**Sélecteur de thème dans la barre du haut du back-office**~~ **fait le 23/11/2026** : dessiné dans Open Design (`journal-audit-dynasty-foret.html` bouton fermé, `…-theme.html` liste ouverte, capture `maquette/images/bo-journal-audit-dynasty-foret-theme-v4.png`) puis posé dans `components/shared/DashboardLayout/components/dashboard-topbar.tsx` : `<ThemeSelect>` à droite de la barre, **centré sur sa hauteur** (`items-center`, comme le bouton de repli du menu), icône du thème choisi, mêmes quatre choix que le catalogue et « Mon profil » ; ouvert, fond `tint/16` et bord `tint` plein ; mobile : avant le hamburger ; **le fil d'Ariane de la barre est masqué sous `sm`** (demandé le 23/11/2026, `hidden sm:block`). **La cloche de la maquette est retirée** (elle n'existe pas dans l'application). Vérifié dans un navigateur (bureau et 390 px, choix « Sombre » appliqué) sur la vraie coque du back-office montée avec un faux utilisateur, puis supprimée ; test `dashboard-topbar.test.tsx`.
6. **Barre d'onglets du bas (mobile)** : volontairement laissée en pastille ivoire (`bg-card/85`), onglet actif en vert ; elle n'est pas dessinée dans la maquette Forêt.
7. **Maquette Open Design : l'entrée « Apparence » du menu du compte et sa fenêtre** ne sont pas dessinées (posées directement en code à la demande du 23/11/2026) ; à reporter dans le projet si la maquette doit rester complète.
8. **Accueil** : seule la navbar a été vue en dynasty ; le hero, la Galerie et « Les signatures » n'ont pas été relus.

## Points ouverts

- **« Système »** : il suit toujours l'appareil (Clair ou Sombre), sans passer par dynasty : comportement inchangé, pas une décision de l'utilisateur. Le libellé « Dynasty », l'icône palette et le rang 4 sont mes choix, à confirmer.
- **Conséquence du nouveau défaut** : un appareil en mode sombre voyait jusqu'ici le lux par défaut ; il verra dynasty (clair) tant qu'il n'a pas choisi. À valider avec l'utilisateur, sans quoi le catalogue change d'ambiance
  pour tous ses visiteurs nocturnes.
- **Un thème sombre dynasty ?** `.dark` reste le lux doré. Pas de variante sombre vert et jaune dessinée.
- **Surfaces non dessinées** : le menu « Filtres » ouvert (« Appliquer » serait le bouton jaune), les états chargement / vide / erreur, le mobile, les survols et les anneaux de focus, l'accueil, la fiche d'un bien, `/decorators`,
  la connexion, et les six autres trames du journal.
- **Les états déjà verts du site** (« En ligne », succès, statuts de transaction) risquent de se confondre avec le vert de marque : à revoir quand le code sera cadré. `--success` devient le vert de marque `#18713C`.
- **Le logo** (`public/logo.png`, blanc et jaune `#CFBE31`) n'est lisible que sur un îlot (vert : 3,19:1, encre : 9,72:1) ; son jaune n'est pas `#F2C335`. À garder tel quel ou à recolorer ?
- **Barre d'état et PWA** : `theme-color` et le manifest sont en encre dans les deux modes (`core/pwa.ts`). Que devient la barre d'état avec la navbar verte du catalogue ?
- **Noms des jetons** : `text-gold`, `--gold-display` et l'échelle `--lux-gold-*` désignent désormais du vert dans ce thème. Garder les noms (la valeur change par thème) ou renommer.
- **Le bouton « Haut de page »** fait 34 px, sous les 44 px recommandés pour le tactile.
- **Correctif Ivoire, indépendant du thème** : la case à cocher d'Ivoire (encre/45) est à 2,85:1, sous le seuil de 3:1 ; la bordure encre/58 la corrigerait aussi en Clair.
