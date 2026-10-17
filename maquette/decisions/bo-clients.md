# BO Clients V4 — liste en cartes et fiche

Relevé de la maquette `maquette/pencil-new.pen`, lu le 17/10/2026 via le MCP `pencil`.

## Liste : « BO Clients V4 - Cards » (`ntHuv`, 1440 × 559)

Le shell (sidebar, topbar) est celui des autres écrans BO ; la trame du Trombinoscope (`RD7HS`) en est copiée. Contenu de la colonne principale (1128 px), de haut en bas, espacé de 20 px :

- **Barre d'outils** (`jUpBN`, 38 px de haut) : à gauche la recherche (380 px, fond `bo-card`, rayon 10, bordure `bo-border`, loupe 15 px, « Rechercher un client... », 12,5 px) ; à droite deux boutons, **« Sélectionner »** (contouré, icône `square-check`, 13 px / 500) et **« Ajouter »** (or plein `bo-accent`, icône `plus`, texte `lux-ink` 13,5 px / 600). Pas de filtres, pas de compteur.
- **Grille de cartes** (`kTNlA`) : lignes de **trois cartes**, 16 px d'écart. Pas de menu « ⋯ » sur la carte.
- **Pagination** (`XjyN1`) : à gauche « Éléments par page » et une liste (valeur 15) ; à droite « Page 1 sur 45 » et **quatre boutons 32 × 32** (première, précédente, suivante, dernière : `chevrons-left`, `chevron-left`, `chevron-right`, `chevrons-right`).

### La carte (365 × 84)

Horizontale, rayon 14, fond `bo-card`, bordure `bo-border` 1 px, padding 16, gap 14, contenu centré verticalement.

- **Médaillon** 52 px rond : initiales (prénom + nom, 16 px / 600). Client actif : fond `bo-accent`, initiales `lux-ink`. Client décédé : fond `bo-border`, initiales `bo-muted`.
- **Ligne 1** : « Prénom Nom » (14,5 px / 600, `bo-text` ; `bo-muted` si décédé) et, à droite, la **pastille de statut** (rayon 999, padding 3 / 8, point de 5 px + texte 10,5 px / 600). « Actif » : fond `bo-accent-soft`, texte et point `bo-accent`. « Décédé » : sans fond, contour `bo-border`, texte et point `bo-muted`.
- **Ligne 2** (gap 6, 12,5 px, `bo-muted`) : icône `phone` 12 px, le téléphone, « • », icône `file-text` 12 px, « N contrats » (« 1 contrat » au singulier, « 0 contrats » au pluriel).
- Cliquer une carte ouvre la fiche du client.

### Correspondance avec les tokens du projet

`bo-card` = `lux-surface-1` · `bo-border` = `lux-cream/12` · `bo-text` = `lux-cream` · `bo-muted` = `lux-muted` · `bo-accent` = `lux-gold` · `bo-accent-soft` = `lux-gold/16` (14 % dans la maquette) · `bo-danger` = `lux-alert`. La maquette est en Inter ; le projet garde sa police.

## Fiche : « BO Client Détail V4 - Mandat perquisition » (`o4kbD`)

Fil d'Ariane « Tableau de bord › Clients › Malick Drake », titre = le nom, sous-titre « Fiche client ». À gauche une **carte profil** (320 px) : médaillon 112 px, nom, pastille « Actif », tuiles Nom / Prénom / Téléphone, boutons **« Modifier »** (contouré) et **« Supprimer »** (rouge plein `bo-danger`). À droite des **onglets** (Locations, Ventes, Mandat perquisition, Prestige) ; l'onglet ouvert liste des fichiers en cartes (recherche, bouton « Ajouter un fichier », pagination « Éléments par page 5 »).

**Modifier et supprimer un seul client se font donc depuis la fiche**, pas depuis la liste.

## Non dessiné

- Le **mode sélection** (après « Sélectionner ») : cases, barre d'actions, texte du bouton. L'app l'a déduit : cases sur les cartes, bouton « Annuler », barre flottante `ActionBar`.
- Le **formulaire d'ajout** (fenêtre ou page) et les états vide, chargement, erreur.
- L'**ordre des cartes** : celui de la maquette n'est pas alphabétique (Drake, Gates, Vance, Lyons, Makua…). L'app trie par nom, de A à Z.
- Le **tri** et les **filtres** : absents de la maquette.

Frames liées : [[bo-trombinoscope]] (même shell), [[bo-comptes]], [[bo-employes]].
