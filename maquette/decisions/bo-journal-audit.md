# BO Journal d'audit V4 — liste, détail en fenêtre, restauration, mobile

Trames dans **Open Design** (projet « Dynasty 8 — Back-office »), 20/11/2026, mises à jour le 21/11/2026 (catégorie en `select`, période en calendrier) :

| Fichier | Contenu | Capture (`maquette/images/`) |
|---|---|---|
| `journal-audit.html` | liste, 1440 px, vue du rôle système | `bo-journal-audit-v4.png` |
| `journal-audit-selection.html` | filtre « À restaurer », lot déplié, 6 éléments cochés, barre d'actions | `bo-journal-audit-selection-v4.png` |
| `journal-audit-periode.html` | sélecteur de période ouvert : bureau (deux mois) et mobile (un mois) | `bo-journal-audit-periode-v4.png` |
| `journal-audit-description.html` | description d'un bien (option C retenue) : états de la carte, texte long, création | `bo-journal-audit-description-v4.png` |
| `journal-audit-detail.html` | fenêtre de détail : modification, suppression, création, lot | `bo-journal-audit-detail-v4.png` |
| `journal-audit-restauration.html` | confirmation, toasts de résultat, menus « ⋮ », vue du Patron | `bo-journal-audit-restauration-v4.png` |
| `journal-audit-mobile.html` | 390 px : fil par jour, feuille du bas | `bo-journal-audit-mobile-v4.png` |

Cadre commun `bo.css`, tokens `tokens.css`, icônes `icons.svg` + **`audit-icons.svg`** (clé, pièces, restaurer, lot, secteur… en plus), et **`journal-audit.css`** (ce
qui est propre au journal). Les sources HTML restent dans le projet Open Design ; le dépôt garde les captures et cette fiche.

**Statut : à valider** (dessinée le 20/11/2026, rien d'implémenté). Décisions de fond (données, permissions, restauration) : `decisions/historique-des-actions.md`.

Page `/admin/audit-logs` (`APP_PAGES.audit`), menu **Administration › Journal d'audit**, sous « Comptes » et « Rôles & permissions ». Réservée aux comptes qui ont
**`audit-log:read-all`** (le rôle système et le Patron) : chacun voit **ses propres** actions dans l'onglet « Mes activités » de « Mon profil » (`audit-log:read`),
jamais ici.

**Thème « dynasty » (23/11/2026)** : la liste existe aussi dans le thème vert, jaune et encre, variante C « Forêt » **retenue** (barre latérale verte, jaune sur le bouton plein et la sélection, 4 lignes cochées et
barre d'actions affichées, étiquettes « Supprimé » et « Restauré » avec icône). Trame Open Design `journal-audit-dynasty-foret.html`, capture `images/bo-journal-audit-dynasty-foret-v4.png` ; variantes écartées
`…-prairie-v4.png` et `…-soleil-v4.png`. Les six autres trames ne sont pas déclinées. Cf. [palette-dynasty.md](../palette-dynasty.md).

## Décision de mise en page : détail dans une fenêtre scrollable, pas dans un aside

Choix de l'utilisateur, le 20/11/2026 : **le détail d'une ligne s'ouvre dans une fenêtre à corps scrollable**, pas dans un panneau latéral. Raison : le journal doit
être **consultable en responsive sur mobile**, et un aside est désactivé sous `sm` (cf. Employés, Décorateurs). La liste garde donc toute sa largeur (1128 px) et
passe à des colonnes de plus. La fenêtre est ouverte par `useModalController` (`<Nom>Modal` dans `components/modal/`, jamais d'aside `detail/` ici) ; sous `sm`
elle se pose en **feuille du bas** (`MOBILE_SHEET_CLASS`, `SheetGrabber`, 92 % de hauteur au plus : `decisions/modales.md`).

## Liste (`journal-audit.html`, 1440 px)

Un **tableau** (`DataTable`, mode serveur, état dans l'URL) : la liste a besoin de tri, de colonnes masquables et de filtres (règle du back-office : cartes sauf besoin de tri).

- **Barre d'outils**, sur **une seule ligne** : recherche « Cible, auteur… » (le nom figé de la cible, l'auteur, le client ou l'appareil du détail) · **Auteur** (liste) · **Catégorie** (liste) ·
  **Période** (calendrier, voir plus bas) · **« À restaurer »** · à droite **Colonnes** et **Exporter** (contour : `audit-log:export`). **Aucun bouton or plein** sur la liste.
- **Catégorie : un `select`** (décision du 21/11/2026, à la place des puces), même `Select` que la période de « Mes activités » ; choix : Toutes les catégories · Ventes · Locations · Biens · Clients ·
  Compte · Équipe · Agence. Les puces de « Mes activités » restent telles quelles (c'est un autre écran).
- **Période : le sélecteur du tableau de bord** (décision du 21/11/2026, à la place d'une liste « 7 / 30 / 90 jours »), **« Cette semaine » par défaut** (du lundi à aujourd'hui) : bouton or quand une période
  s'applique, panneau avec les périodes prédéfinies à gauche (Toute la période, Aujourd'hui, 7 derniers jours, 30 derniers jours, Cette semaine, Ce mois-ci, Le mois dernier, Cette année) et le calendrier de
  plage à droite (deux mois, un seul sur mobile), puis « Appliquer ». Même composant que celui du tableau de bord, **promu dans `components/shared/PeriodPicker/`** (`PeriodPicker`) avec ses textes en paramètres (règle 12 de `convention-code.md`) ; seule la phrase d'aide change : « Actions faites pendant la période ». La période borne les actions par leur date.
  Trame : `journal-audit-periode.html`.
- **« À restaurer »** : bouton à bascule avec son compteur (suppressions pas encore restaurées **dans la période et les filtres affichés**) ; **rôle système seulement**.
- **Colonnes** : case · **DATE** (jj-mm-aaaa, l'heure dessous, tri par défaut décroissant) · **AUTEUR** (avatar, « Prénom Nom », grade dessous) · **ACTION** · **CATÉGORIE**
  (masquable) · menu « ⋮ ». Auteur et Catégorie sont masquables par « Colonnes ».
- **ACTION** : médaillon de catégorie (or pour une action métier, neutre pour compte, équipe, sécurité, paramètres, agence et privé, **rouge** pour une suppression), titre « Libellé — cible » (nom de la cible **à
  l'instant de l'action**), dessous le résumé (« Client : Malick Drake · Del Perro », « Nom, Prix de vente… », « Employé → Manageur »), à droite le **montant** (pastille or : une
  vente, une location « 60 $ / jour » : une location se paie par jour, la capture `bo-journal-audit-v4.png` dit encore « / mois ») ou l'étiquette **Supprimé** (rouge) / **Restauré** (neutre).
- **Une ligne ouvre le détail** (clic sur la ligne ; survol en or/8). Seules les **suppressions restaurables et pas encore restaurées** ont une case à cocher (rôle système) ; les
  autres lignes n'en ont pas. La case d'en-tête est **partielle** quand une partie de la page est cochée.
- **Lot** : une suppression groupée est **une ligne dépliable** (« 3 biens supprimés », chevron), ses éléments dessous ; cocher le lot coche ses éléments (les lignes d'un même `batchId`).
- **Pagination** partagée (15 par page).

## Fenêtre de détail (`journal-audit-detail.html`)

Fenêtre de 600 px : **en-tête fixe** (médaillon, titre « Bien modifié », « Cible · 20-11-2026 à 09:58 », croix), **corps qui défile** (barre de défilement et dégradé en bas), **pied fixe**.
Le corps commence par deux cartes : **Auteur** (avatar, nom) et **Cible** (nom à cet instant). Ensuite, selon l'action :

1. **Modification** — « Modifications · N » : une carte par champ changé, avec le libellé du champ et sa nature à droite. **Ancienne valeur** (rouge, barrée) → **nouvelle valeur** (or doux) pour
   texte, montant et référence (type, catégorie, secteur : le nom figé). **Texte riche** (la description d'un bien) : les **blocs retirés et ajoutés** du Markdown, voir plus bas.
   **Liste** (photos) : les données brutes, `+ salon-01.jpg` / `− facade-2019.jpg`, avec « 3 ajoutées · 1 retirée ». Pied : « Fermer » et « Ouvrir la fiche du bien » (contour or).
2. **Suppression** — bandeau « Cette fiche est archivée, pas détruite : elle peut être restaurée par un administrateur », puis **« Instantané de la fiche »** (libellé / valeur). Pied :
   « Fermer » et **« Restaurer »** (or plein, rôle système seulement ; pour les autres, le pied n'a que « Fermer »).
3. **Création** — **« Saisie »** : les champs saisis en libellé / valeur, la description en Markdown, puis les photos ajoutées. Pied : « Fermer » et « Ouvrir la fiche du bien ».
4. **Lot** (lignes de même `batchId`) — un compteur de cibles, une carte par élément avec « Restaurable » ; pied : « Fermer » et « Restaurer les 3 biens ».

## Description d'un bien : option C retenue (21/11/2026)

La description d'un bien est un texte riche (document TipTap en base, Markdown pour l'app). **Option C retenue** : la fenêtre de détail montre les **blocs retirés et ajoutés** du Markdown. Le surlignage des mots (C+) est
**écarté**, et il n'y a **aucune limite de longueur**. Trame : `journal-audit-description.html` (la carte est aussi dans `journal-audit-detail.html` et dans la feuille du mobile). Données : `decisions/historique-des-actions.md`.

- **Carte « Description »** de la liste des modifications : à droite l'ampleur (« 412 → 538 caractères », le compte du texte lu, sans la syntaxe Markdown, comme le compteur du formulaire), dessous **une ligne par bloc**
  ajouté ou retiré : **`−`** sur fond rouge/8 (bloc retiré), **`+`** sur fond or/12 (bloc ajouté), le texte en `--fg-2`. Seuls les blocs qui changent figurent (paragraphe, titre, élément de liste), pas les blocs inchangés.
- **Le Markdown est affiché tel qu'il est stocké**, sans rendu : les signes (`**`, `##`, `-`) en gris (`--meta`). Aucun éditeur, aucune dépendance à TipTap, et un changement de mise en forme reste visible.
- **États** : description **vide** puis remplie (que des `+`, « 0 → 214 caractères ») ; **effacée** (que des `−`) ; **mise en forme seule** (même texte, signes différents, « 214 → 214 caractères » et la mention « Seule la mise en forme a
  changé. ») ; **texte long** : **affiché en entier**, sans coupure ni mention de troncature, la fenêtre défile (« Aucune limite de longueur : la fenêtre défile. »).
- **Création** : sous « Saisie », la carte Description montre le Markdown saisi en entier, une ligne par bloc, sans marqueur (fond neutre), avec son nombre de caractères.

## Restauration (`journal-audit-restauration.html`, `journal-audit-selection.html`)

- **Barre d'actions** de la sélection (`SelectionActionBar`, flottante, en bas) : « N sélectionnés » · **« Restaurer »** (le seul bouton or plein de la page) · croix.
- **Fenêtre de confirmation** « Restaurer 6 éléments ? » (« Ils retrouvent leur place dans l'application. Chaque restauration est inscrite au journal. ») : les éléments **groupés par
  ressource, dans l'ordre d'exécution** (Clients, Biens, Locations et ventes, Secteurs : les parents d'abord), chacun avec la date de suppression et son auteur, puis la note sur
  les refus possibles (« nom déjà repris, bien ou client toujours supprimé »). Pied : « Annuler » et « Restaurer 6 éléments ». Une seule requête par ressource ; un seul toast.
- **Toasts** (`@/lib/toaster`) : succès « 6 éléments restaurés » ; **partiel** « Restauration partielle — 5 éléments restaurés sur 6. Refusé : Une zone porte déjà ce nom. » (raisons sans
  doublon en description) ; **échec** « Restauration impossible » + la raison.
- **Menu « ⋮ »** : « Voir le détail », « Ouvrir la fiche » (grisée pour une suppression : la fiche est archivée), puis **« Restaurer »** (or) en dernier. Pour un lot : « Déplier le lot »
  et « Restaurer les 3 biens ». Une ligne déjà restaurée, ou non restaurable, a « Restaurer » grisé.
- **Vue du Patron** (`audit-log:read-all`, sans `restore`) : la même liste, **sans** bouton « À restaurer », sans cases, sans « Restaurer » (menu et pied de fenêtre) ni barre d'actions ; « Exporter » reste.

## Mobile (`journal-audit-mobile.html`, 390 px)

- **Topbar** comme le reste du back-office (`decisions/layout-back-office.md`) : avatar du compte à gauche, titre, **hamburger à droite**.
- Sous `md`, le **tableau devient un fil de cartes regroupées par jour** (« Aujourd'hui », « Hier »…), comme le fil de « Mes activités » : médaillon, titre, résumé, puis l'auteur en
  petit (avatar de 16 px, « Prénom Nom · heure ») ; le montant ou l'étiquette à droite. Un appui ouvre le détail.
- **Recherche pleine largeur** avec deux boutons carrés : **filtres** (Auteur) et **Sélectionner** (mode sélection, rôle système). Dessous, **Période** (or, « Cette semaine ») et **Catégorie** côte à côte, en `select`
  pleine largeur, puis le bouton **« À restaurer »** (rôle système). Le panneau de période mobile : périodes prédéfinies en ligne (qui défilent), un seul mois, « Appliquer ».
- **Détail et restauration en feuille du bas** : même contenu que la fenêtre de bureau, cartes en une colonne, pied « Fermer » + action sur toute la largeur.

## Ce qui n'est pas dessiné

États de chargement (squelettes), vide (« Aucune action ne correspond à ces filtres. ») et erreur (« Réessayer ») : ceux du `DataTable` / des listes du back-office, à reprendre tels quels.
Menus « Auteur », « Catégorie » et « Colonnes » (briques du `DataTable` et `Select`) ; la feuille de filtres du mobile (Auteur) ; le mode sélection du mobile (cartes qui se cochent, comme les listes en cartes) ; la fenêtre de
restauration pendant l'envoi (`useModalLock`).

## Hypothèses à valider

- **Catégories** : Ventes, Locations, Biens, Clients, Compte, **Équipe** (employés, comptes, rôles, suspensions) et **Agence** (secteurs, marges, taxes, décorateurs, galerie). Remplace la liste
  « équipe, accès, sécurité » de la fiche de décisions, trop fine pour des puces.
- « Exporter » : format et contenu non tranchés.
