# BO Décorateurs V4 — liste en cartes

Trame faite le 31/10/2026 dans **Open Design** (et non dans `pencil-new.pen` : quota pen.dev atteint).
Projet Open Design « Dynasty 8 — Back-office », fichier `decorateurs.html` ; capture :
`maquette/images/bo-decorateurs-v4.png`.

Page du back-office réservée aux comptes qui ont `decorator:read` (catalogue :
`decorator:read|create|update|delete|update-photo`). Menu : **Gestion de l'entreprise › Décorateurs**,
entre Employés et Charges (`NAV_SECTIONS`). Route : `manage-decorators` selon la demande ; `APP_PAGES.manageDecorators`
dit encore `/dashboard/decorators` — à aligner.

## Trame (1440 px, shell BO)

- **Sidebar** 256 px (fond `lux-surface-1`), item « Décorateurs » actif (fond `lux-gold/16`, texte `lux-gold`).
- **En-tête** : fil d'Ariane « Gestion de l'entreprise › Décorateurs », titre « Décorateurs » (27 px / 700),
  sous-titre « Gestion des décorateurs » (= `APP_PAGES.manageDecorators.description`).
- **Barre d'outils** (38 px, gap 12) : recherche 380 px « Rechercher un décorateur (nom, téléphone)... » ;
  menu **statut** (`circle-dot`, « Tous les statuts » : Tous / En ligne / Masqué) ; pastille « 8 décorateurs »
  (`lux-gold/16`) ; à droite **« Sélectionner »** (contouré) et **« Ajouter un décorateur »** (le seul bouton or).
- **Grille** : cinq cartes par ligne, 16 px d'écart, colonne de 1128 px.
- **Pagination** : « Éléments par page » 15, « Page 1 sur 1 », quatre boutons 32 × 32.

## La carte (portrait 3:4, ≈ 213 × 284)

Reprend la carte du Trombinoscope (`RD7HS`) : photo bord à bord, rayon 18, bordure `lux-cream/12`, dégradé bas
(transparent jusqu'à 45 %, `lux-ink` 95 %). Le format 3:4 est celui du recadrage des photos (comme les employés).

- **Haut gauche** : pastille verre (fond `lux-ink/65`, flou 12 px) de **visibilité dans le catalogue** :
  « En ligne » (point or lumineux, bordure `lux-gold/30`) ou « Masqué » (icône `eye-off`, bordure `lux-stone/40`,
  texte `lux-muted`).
- **Bas** : « Prénom Nom » (15 px / 600) puis le téléphone en pastille verre (icône `phone` or).
- **Masqué** : photo désaturée et assombrie, nom en `lux-muted`.
- **Sans photo** : fond dégradé brun, médaillon 72 px (initiales `lux-gold-soft`, fond `lux-gold/16`) et
  « Photo non renseignée » (icône `image-off`).
- **Survol** (dessiné sur Spencer Dante) : contour or + `shadow-lux-gold`, pastille « Modifier » en haut à droite,
  téléphone en or plein et bouton rond de copie.
- Cliquer la carte ouvre la modification (ou une fiche, si on en fait une) ; pas de menu « ⋮ » sur la carte.

## Hypothèses à confirmer

- **Données d'un décorateur** : seulement photo, prénom, nom, téléphone et visibilité dans le catalogue. Pas de
  spécialité, de description ni de lien vers un employé : le modèle n'existe pas encore.
- **Visibilité « En ligne / Masqué »** : supposée, sur le modèle des biens (interrupteur En ligne), puisque les
  décorateurs sont montrés dans le catalogue public.
- Portraits : stand-ins IA du Trombinoscope (`maquette/images/trombinoscope/`), noms et numéros inventés.

## Non dessiné

Mode sélection et barre d'actions groupées, fenêtre d'ajout / de modification (avec recadrage 3:4), confirmation
de suppression, états vide, chargement et erreur, version mobile.

Frames liées : [[bo-trombinoscope]] (carte), [[bo-clients]] (shell, barre d'outils, pagination).
