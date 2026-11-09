# BO Clients V4 — liste en cartes et fiche

Relevé de la maquette `maquette/pencil-new.pen`, lu le 17/10/2026 via le MCP `pencil`.

## Liste : « BO Clients V4 - Cards » (`ntHuv`, 1440 × 586)

Le shell (sidebar, topbar) est celui des autres écrans BO ; la trame du Trombinoscope (`RD7HS`) en est copiée. Contenu de la colonne principale (1128 px), de haut en bas, espacé de 20 px :

- **Barre d'outils** (`jUpBN`, 38 px de haut) : à gauche la recherche (380 px, fond `bo-card`, rayon 10, bordure `bo-border`, loupe 15 px, « Rechercher un client... », 12,5 px) ; à droite deux boutons, **« Sélectionner »** (contouré, icône `square-check`, 13 px / 500) et **« Ajouter »** (or plein `bo-accent`, icône `plus`, texte `lux-ink` 13,5 px / 600). Pas de filtres, pas de compteur. *(18/10/2026 : l'app ajoute un menu d'état « Tous / Actif / Décédé » à droite de la recherche, même style que les menus de la fiche ; il n'est pas encore dessiné dans la maquette.)*
- **Grille de cartes** (`kTNlA`) : lignes de **trois cartes**, 16 px d'écart. Pas de menu « ⋯ » sur la carte.
- **Pagination** (`XjyN1`) : à gauche « Éléments par page » et une liste (valeur 15) ; à droite « Page 1 sur 45 » et **quatre boutons 32 × 32** (première, précédente, suivante, dernière : `chevrons-left`, `chevron-left`, `chevron-right`, `chevrons-right`).

### La carte (365 × 93)

Horizontale, rayon 14, fond `bo-card`, bordure `bo-border` 1 px, padding 16, gap 14, contenu centré verticalement.

- **Médaillon** 52 px rond : initiales (prénom + nom, 16 px / 600). Client actif : fond `bo-accent`, initiales `lux-ink`. Client décédé : fond `bo-border`, initiales `bo-muted`.
- **Ligne 1** : « Prénom Nom » (14,5 px / 600, `bo-text` ; `bo-muted` si décédé) et, à droite, la **pastille de statut** (rayon 999, padding 3 / 8, point de 5 px + texte 10,5 px / 600). « Actif » : fond `bo-accent-soft`, texte et point `bo-accent`. « Décédé » : sans fond, contour `bo-border`, texte et point `bo-muted`.
- **Ligne 2** : le **téléphone seul** (gap 6, 12,5 px, `bo-muted`) : icône `phone` 12 px et le numéro (`Phone Row`).
- **Ligne 3** (`Counts Row`, mêmes réglages) : icône `file-text` 12 px, « N contrats » (« 1 contrat » au singulier, « 0 contrats » au pluriel), « • », icône `folder` 12 px, « N documents » (« 1 document » au singulier, « 0 documents » au pluriel : le nombre de documents du client).

  Modifié le 18/10/2026 : les documents d'abord ajoutés à la ligne du téléphone (avec le mot, 292 px : débordement des 267 px de l'`Info` ; seuls l'icône et le nombre tenaient), puis le téléphone passe **seul sur sa ligne**, ce qui libère la place du mot. La ligne la plus large fait 194 px (`Info` : 267 px, ou 235 px en mode sélection). Les `Info` ont maintenant trois lignes (gap 6) : la carte fait 93 px de haut au lieu de 84, et les frames `ntHuv` et `VzbTt` gagnent 27 px. L'app suit (carte, `Client.documentCount`, mock).
- Cliquer une carte ouvre la fiche du client.

### Correspondance avec les tokens du projet

`bo-card` = `lux-surface-1` · `bo-border` = `lux-cream/12` · `bo-text` = `lux-cream` · `bo-muted` = `lux-muted` · `bo-accent` = `lux-gold` · `bo-accent-soft` = `lux-gold/16` (14 % dans la maquette) · `bo-danger` = `lux-alert`. La maquette est en Inter ; le projet garde sa police.

## Fiche : « BO Client Détail V4 - Bento » (`G5XW7D`, 1440 × 753) — la vue à suivre

Décidé le 17/10/2026 : pour un client unique, on suit la **vue bento**, pas la trame `o4kbD` (plus bas,
pour mémoire). Relevé via le MCP `pencil` le 17/10/2026. Autres frames de fiche : `cM896` « BO Client
Détail V4 » (non relevée), `o4kbD` « Mandat perquisition ».

**Bandeau de titre** (comme toutes les pages BO de la maquette) : fil d'Ariane « Tableau de bord ›
Clients › *Malick Drake* » (le dernier niveau est le nom du client), titre = le nom (27 px), **sous-titre**
« Fiche client ». Sur la liste, le sous-titre est « Gestion des clients » : toutes les pages ont un
sous-titre, que la topbar de l'app n'affiche pas encore.

**Colonne principale** : `Main` (padding 20 / 28 / 28 / 28, gap 20). `Content Row` (gap 24) : la carte
profil de 320 px et le panneau de droite (`fill`), alignés en haut ; puis la pagination.

### Carte profil (`GxCwM`, 320 × 495)

Verticale, centrée, gap 20, padding 28, fond `lux-surface-1`, bordure `lux-cream/12`, rayon 16.

- **Avatar** 96 px rond, fond `lux-gold`, initiales (prénom + nom) `lux-ink` 30 px / 700.
- **Nom** 20 px / 700 `lux-cream`, puis la **pastille de statut** (gap 6, padding 4 / 10, rayon 999, fond
  `lux-gold/16`, point de 6 px et texte « Actif » en `lux-gold` 12 px / 600).
- **Tuiles** « Nom » et « Prénom » côte à côte (gap 12), puis « Téléphone » en pleine largeur : padding
  12, fond `lux-ink`, rayon 10, libellé 11,5 px `lux-muted`, valeur 14,5 px / 700 `lux-cream`.
- **Actions** (gap 10), pleine largeur, padding 11 / 0, rayon 10, texte 13 px / 600 : **« Modifier »**
  (fond `lux-ink`, bordure `lux-cream/12`, texte `lux-cream`) et **« Supprimer »** (fond `lux-alert`
  `#FF6A4D`, texte `lux-ink`).

### Panneau de droite (`R0Pi4D`, 784 px, gap 16)

- **Onglets** (gap 8, sans conteneur autour) : **Contrats** et **Documents** (modifié le 18/10/2026 ;
  avant : Locations, Ventes, Mandat perquisition, Prestige). Padding 9 / 16, rayon 10, 13 px. Actif :
  fond `lux-gold/16`, texte `lux-gold` 600. Inactif : transparent, `lux-muted` 500.
- **Titre de section** (« Contrats ») 20 px / 700, puis la **barre de filtres** (`Toolbar`, `o5LM8H`,
  gap 12, 38 px) : la **recherche** (`fill`, fond `lux-surface-1`, bordure `lux-cream/12`, rayon 10,
  loupe 15 px, « Rechercher... » 12,5 px) et, à sa droite, deux **menus de sélection** de même hauteur
  (fond `lux-surface-1`, bordure `lux-cream/12`, rayon 10, padding 0 / 12, gap 8, icône 14 px
  `lux-muted`, valeur 12,5 px / 600 `lux-cream`, chevron 12 px) :
  - **Type de contrat** (`Kif1f`, icône `list-filter`, « Tous les types ») : Tous les types, **Locations,
    Ventes, Prestiges** ;
  - **Tri** (`KUHe6`, icône `arrow-down-wide-narrow`, « Date de création ») : par **date de création**,
    **décroissant** (récents d'abord, par défaut) ou **croissant** (anciens d'abord) ;
  - **Statut** (`n1lbnn`, dernier menu, icône `circle-dot`, « Tous les statuts ») : Tous les statuts,
    **En cours, Terminé, Annulé**. « Signé » et « En attente » restent des pastilles de carte, sans
    entrée dans ce menu.
  Les menus ouverts ne sont pas dessinés.
- **Bento** : colonne de rangées (gap 16) ; chaque rangée mêle une carte **`fill`** (≈ 488 px) et une carte
  de **280 px**, **en alternance** : rangée 1 `[fill, 280]`, rangée 2 `[280, fill]`.
- **Carte de contrat** (padding 18, gap 12, fond `lux-surface-1`, bordure `lux-cream/12`, rayon 14) :
  - *Head* (espacé) : à gauche une tuile d'icône 34 × 34 (fond `lux-gold/16`, rayon 9, icône lucide 17 px
    `lux-gold` : `building-2` Appartement, `house` Villa, `warehouse` Loft, `building` Duplex) et la
    catégorie (11 px / 600 `lux-muted`) ; à droite la **pastille de statut** (gap 5, padding 4 / 9, rayon
    999, point de 5 px, texte 10,5 px / 600) : « En cours » et « Signé » = fond `lux-gold/16` + `lux-gold` ;
    « Terminé » et « En attente » = transparent, contour `lux-cream/12`, `lux-muted`.
  - Titre du bien 16 px / 700 `lux-cream` ; *Meta* « Agent • Location LS » ou « Agent • Vente » 11,5 px
    `lux-muted` ;
  - *Bottom* (espacé, alignés en bas) : le **prix** 20 px / 800 `lux-cream` et la **date**
    (« 19-09-2026 à 02:18 ») 10,5 px `lux-muted` ;
  - *Refs* « Clé 4598 · Facture — » (ou « Facture INV-0231 ») 10,5 px `lux-muted`.
- **Pagination** : celle de la liste (« Éléments par page », valeur 5 ; « Page 1 sur 1 »).

### Incohérences de la maquette (décisions de l'app, à confirmer)

- La carte « Loft Central » (meta « Vente ») est sous l'onglet Contrats avec le filtre « Tous les types » :
  la maquette montre un mélange, ce qui est cohérent. Le filtre **Prestiges** suppose un type de contrat
  « prestige » que le modèle de l'app (`ClientContract` : location / vente) n'a pas encore. **Depuis le
  28/10/2026** : plus de `ClientContract` ; le menu propose Locations, Ventes puis les types de bien de la
  base (`property_types`), et les statuts sont ceux de `transactions` (cf. `decisions/clients.md`).
- Malick Drake a **4 cartes** ici et « 3 contrats » sur la liste (`ntHuv`) ; la pagination dit 5 par page
  pour 4 cartes. Les données fictives de l'app suivent le nombre de la liste.
- L'onglet **Documents** liste des fichiers (`o4kbD`) : sans feature de stockage, l'app y affiche un
  état vide.

### Onglet Documents : « BO Client Détail V4 - Documents » (`o4kbD`, ex-« Mandat perquisition »)

Renommée le 18/10/2026 : le titre de section et l'onglet actif disent **« Documents »** au lieu de
« Mandat perquisition » ; les onglets sont les deux mêmes que sur le Bento (Contrats, Documents). Le
contenu ne change pas. Fil d'Ariane « Tableau de bord › Clients › Malick Drake », titre = le nom, sous-titre « Fiche client ». À gauche la même **carte profil** (320 px, médaillon 96 px). À droite : titre de section « Documents » avec, à sa droite, le bouton or **« Ajouter un fichier »** (icône `upload`), une recherche « Rechercher un fichier... », puis une **grille bento** de cartes de fichier (tuile d'icône `file-text`, pastille de format PDF / XLSX, titre, nom du fichier, taille, « Uploadé le … à … »), et la pagination « Éléments par page 5 ». Pas de filtre ni de tri ici.

**Relevé détaillé de `o4kbD` (Pencil, 09/11/2026)** : `Section Head` (espacé, centré) : titre 20 px / 700 `lux-cream` et bouton or 9 / 14,
rayon 10, icône `upload` 15 px `lux-ink`, texte 13 px / 600. `Search` : 38 px, fond `lux-surface-1`, bordure `lux-cream/12`, rayon 10, loupe
15 px, « Rechercher un fichier... » 12,5 px `lux-muted`. `Documents Bento` : rangées de 157 px (gap 16), `[fill 488, 280]` puis `[280, fill]`,
comme le bento des contrats. **Carte de fichier** (padding 18, gap 12, fond `lux-surface-1`, bordure `lux-cream/12`, rayon 14) : *Head* espacé :
tuile 34 × 34 (fond `lux-gold/14`, rayon 9, icône 17 px `lux-gold` : `file-text`, `file-spreadsheet` pour un tableur) et pastille de format (contour
`lux-cream/12`, rayon 999, 3 / 8, 10,5 px / 600, interlettrage 0,4, `lux-muted`) ; titre 16 px / 700 `lux-cream` ; nom du fichier 11,5 px `lux-muted` ;
*Bottom* (espacé, aligné en bas) : taille 15 px / 700 (« 245 Ko ») et « Uploadé le 19-09-2026 à 02:18 » 10,5 px `lux-muted`.

**Ce que l'app ajoute (10/11/2026), absent de la maquette** : le **titre** et la **description** (nullable) d'un document, saisis à l'ajout ;
la fenêtre d'**ajout multiple en 2 étapes** (10 fichiers au plus, PNG / JPG / WebP / AVIF / PDF, 5 Mo, clic extérieur désactivé) ; la fenêtre
d'**aperçu** d'un document (clic sur la carte : fichier, description, « Ouvrir dans un onglet », « Supprimer » avec confirmation). La
description n'est que dans l'aperçu, pas sur la carte. Un fichier XLSX, dessiné ici, est refusé par l'app (formats demandés : images et PDF).
Cf. `decisions/documents-des-clients.md`. **Les deux fenêtres sont à dessiner dans la maquette.**

**Modifier et supprimer un seul client se font donc depuis la fiche**, pas depuis la liste.

> *18/10/2026 : l'app ajoute l'action **« Décès »** (tête de mort) à la barre de sélection et sa fenêtre « Déclaration de décès » (interrupteur « État du décès », OUI / NON), d'après une référence fournie ; ni l'action ni la fenêtre ne sont encore dessinées dans la maquette.*

## Mode sélection : « BO Clients V4 - Cards (Sélection active) » (`VzbTt`, 1440 × 661)

**Dessiné** (une version précédente de cette fiche le disait à tort absent). Lecture à l'œil de l'export ;
**les valeurs exactes sont à relever (Pencil) avant d'aligner l'app**.

- « Sélectionner » actif : fond or léger, texte et icône (`square-check`) or ; « Ajouter » ne change pas.
- **Barre de sélection** dans le flux, sous la barre d'outils, pleine largeur (≈ 55 px) : fond et bordure
  or léger. À gauche « **2 clients sélectionnés** » (or, 600). À droite : **« Exporter »** (contouré, icône
  `download`), **« Supprimer »** (contour `lux-alert`, icône `trash`), **« Annuler »** (sans fond,
  icône `x`).
- **Cartes** : une **case 18 × 18 à gauche du médaillon** (cochée : fond or et coche) ; une carte cochée a
  la bordure dorée.
- **Ajout demandé, absent de la maquette** : en mode sélection, « Ajouter » est remplacé par « Tout
  sélectionner » (la page affichée), puis « Tout désélectionner ». L'app le fait déjà.
- **Écart avec l'app** : l'app a une `ActionBar` flottante en bas (« N sélectionnés », « Supprimer la
  sélection ») et « Annuler » dans la barre d'outils ; pas d'« Exporter ». À aligner.

## Non dessiné

- Le **formulaire d'ajout** (fenêtre ou page) et les états vide, chargement, erreur. Idem pour l'onglet Documents : fenêtres d'ajout et d'aperçu, états vide / chargement / erreur.
- L'**ordre des cartes** : celui de la maquette n'est pas alphabétique (Drake, Gates, Vance, Lyons, Makua…). L'app trie par nom, de A à Z.
- Le **tri** et les **filtres** de la liste : absents de la maquette (sauf le menu d'état, ajouté dans l'app et à dessiner).

Frames liées : [[bo-trombinoscope]] (même shell), [[bo-comptes]], [[bo-employes]].
