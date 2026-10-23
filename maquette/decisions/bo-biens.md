# BO Biens V4 — liste des biens (tableau ou cartes)

Trames dessinées le 23/10/2026 dans `maquette/pencil-new.pen` (MCP `pencil`), à la demande : la maquette
n'avait que l'éditeur (« BO Ajouter un bien V4 »). Le tableau part de la copie de « BO Locations - Ventes
V4 » (`QJktN`) ; les photos et noms des biens viennent de « BO Biens d'exception V4 » (`St06k`). Page pensée
pour le **gérant** : état du parc, prix, type et catégorie d'un coup d'œil.

## Les frames (1440 px de large)

| Frame | Nom | Hauteur |
|---|---|---|
| `ohrcM` | BO Biens V4 (vue tableau, par défaut ; infobulles des interrupteurs) | 700 |
| `dx49z` | BO Biens V4 — Vue cartes (défilement infini) | 1482 |
| `RVr89` | BO Biens V4 — Colonnes (Adresse affichée), menu « Colonnes » ouvert | 700 |
| `R5PJu` | BO Biens V4 — Filtres, panneau « Filtres » ouvert | 700 |

En-tête : fil d'Ariane « Agence immobilière › Biens », titre « Biens », sous-titre « Gestion des biens
immobiliers ».

## Barre d'outils

Recherche à gauche (« Rechercher un bien, une adresse… », 400 px). À droite :

1. **Sélecteur de vue** (`View Toggle`) : groupe de deux boutons-icônes 34 px dans un cadre `bo-card`
   (rayon 10, padding 3) : `table-2` (tableau) et `layout-grid` (cartes). Actif : fond `bo-accent-soft`,
   icône `bo-accent` ; inactif : transparent, `bo-muted`.
2. **Filtres** (les deux vues).
3. **Colonnes** : **vue tableau seulement** (absent de la vue cartes).
4. **Ajouter** (or plein, le seul de la page) → l'éditeur.

Bouton ouvert (Filtres, Colonnes) : fond `bo-accent-soft`, contour `bo-accent`.

**Filtres actifs** (code seulement, 23/10/2026 : la frame `R5PJu` ne dessine pas de pastille) : repris du bouton de
Locations - Ventes (`hpXHz`) — fond `bo-accent-soft`, contour `bo-accent` à 16 %, libellé et icône `bo-accent`, pastille
`Count Badge` de 18 px (rond `bo-accent`, nombre 11 / 700 `lux-ink`). À dessiner dans `ohrcM` si la maquette doit rester
la référence.

## Vue tableau (`ohrcM`)

Tableau de `QJktN` (`bo-card`, rayon 14, en-tête 44 px sur `#F2ECE105`, lignes de 68 px séparées par un
filet `bo-border`), pagination en pied (« Éléments par page », « Page 1 sur N », quatre boutons).

| Colonne | Largeur | Tri | Contenu |
|---|---|---|---|
| case | 40 | — | sélection |
| **Bien** | 300 | oui (`name`) | vignette de couverture 60 × 42 (rayon 8, contour `bo-border`, **opacité 0,45 si hors ligne**) + nom 13,5 / 600 |
| Adresse | — | non | **masquée par défaut** (voir « Colonnes ») |
| **Type** | 140 | non | texte 13,5 / 500 |
| **Catégorie** | 140 | non | pastille à contour `bo-border` (rayon 999, 12 / 500) ; « — » `text-disabled` sans catégorie |
| **Loyer** | 130 | oui (`rentalPrice`) | « $4 500 » 13,5 / 600 ; « — » si le mode ne le comprend pas |
| **Prix de vente** | 140 | oui (`salePrice`) | idem |
| **Disponible** | 92 | non | interrupteur |
| **En ligne** | 86 | non | interrupteur |
| ⋮ | 28 | — | menu de ligne (Modifier, puis Supprimer en dernier) |

**Tous les textes du tableau sont sur une seule ligne** (décidé le 23/10/2026) : en-têtes, nom, adresse,
type, catégorie, prix. C'est déjà le comportement de `components/ui/table.tsx` (`whitespace-nowrap` sur les
cellules et l'en-tête) : une colonne prend la largeur de son contenu, et si le tableau dépasse la largeur
de la page, **il défile horizontalement** (`overflow-x-auto` du conteneur), jamais de retour à la ligne.

**Interrupteurs** (34 × 20, padding 2, rond 16) : activé = fond `bo-accent`, rond `lux-ink` à droite ;
désactivé = fond `bo-border`, rond `bo-muted` à gauche. Cliquer bascule la valeur (`PATCH
/property/[id]` avec `isAvailable` ou `isOnline`).

**Infobulles** (une par colonne, au survol de l'interrupteur) : bulle `bo-text` (crème), rayon 8, padding
8 / 11, 240 px ; titre 12 / 600 et texte 11,5 en `lux-ink` (opacité 0,75 pour le texte). Le texte dit
l'état puis l'action :

| Interrupteur | Activé | Désactivé |
|---|---|---|
| Disponible | « **Disponible** — Il peut être loué ou vendu. Cliquer pour le marquer indisponible. » (dessinée) | « **Indisponible** — Réservé ou loué. Cliquer pour le rendre disponible. » |
| En ligne | « **En ligne** — Visible dans le catalogue public. Cliquer pour le retirer. » | « **Hors ligne** — Invisible dans le catalogue public. Cliquer pour le mettre en ligne. » (dessinée) |

La maquette montre deux infobulles à la fois pour documenter les deux colonnes ; dans l'app, une seule à la
fois.

## Colonnes (`RVr89`)

Menu de `vYimd` (248 px, ombre, « COLONNES AFFICHÉES » et compteur « 8 / 8 », pied « Réinitialiser » /
« Tout afficher »). Ordre : Bien (verrouillé, cadenas), **Adresse**, Type, Catégorie, Loyer, Prix de vente,
Disponible, En ligne. **Adresse est décochée par défaut** (`initialColumnVisibility`) ; cochée, elle
s'insère après Bien (texte 12,5 `bo-muted`, sur une ligne) et les largeurs se resserrent (Bien 240,
Adresse 212, Type et Catégorie 100, Loyer 82, Prix de vente 115).

## Filtres (`R5PJu`)

Panneau de `L5HWkI` (320 px, en-tête « Filtres » et croix, pied « Réinitialiser » / « Appliquer » or).
Cinq listes, une par filtre du DTO (`listPropertiesSchema`) :

| Champ | Valeur par défaut | Paramètre |
|---|---|---|
| Type | Tous les types | `typeId` |
| Catégorie | Toutes les catégories | `categoryId` |
| Mode de commercialisation | Tous les modes | `commercialMode` |
| Disponibilité | Tous les biens | `isAvailable` |
| Mise en ligne | Tous les biens (la trame montre « Hors ligne » choisi, en `bo-accent`) | `isOnline` |

## Vue cartes (`dx49z`) — défilement infini

Grille de **4 cartes par ligne** (gap 16), sans pagination : la page suivante se charge en arrivant en bas
(une rangée de 4 cartes-squelettes, puis « 12 sur 41 biens chargés » avec l'indicateur de chargement, centré
sous la grille).

La carte (≈ 270 px, `bo-card`, rayon 14, contour `bo-border`) :

- **Photo** 160 px (couverture). En haut à gauche, la **pastille d'état** (fond `#0B0908CC`, rayon 999,
  point 6 px + 11 / 600) : « En ligne » (point `bo-accent`), « Indisponible » (point `lux-alert`),
  « Hors ligne » (point `bo-muted`, et la photo est assombrie d'un voile `#0B0908A6`). Un seul état, par
  priorité : hors ligne, puis indisponible, puis en ligne. En haut à droite, le menu ⋮ dans un rond 28 px
  de même fond.
- **Corps** (padding 14 / 14 / 12) : nom 14,5 / 600, puis « Type · Catégorie · Quartier » (12, `bo-muted` ;
  « Sans catégorie » à défaut) ; deux colonnes **LOYER** / **PRIX DE VENTE** (libellé 10,5 / 600
  majuscules, valeur 14 / 600, « — » `text-disabled` si non concerné).
- **Pied** sous un filet : « Disponible » et « En ligne » avec leur interrupteur (mêmes interrupteurs et
  infobulles que le tableau).

**Image de secours** (code seulement, 23/10/2026 : aucune frame ne la dessine) : un bien sans photo, ou dont la photo ne
se charge pas, montre une illustration (villa en traits d'or sur fond quasi noir) à la place de sa couverture, tableau et
cartes. Voir `decisions/liste-des-biens.md`. À dessiner dans `ohrcM` / `dx49z` si la maquette doit rester la référence.

## Règles pour l'app

- La vue choisie est dans l'URL (`?vue=cartes`, nuqs) ; le tableau est la vue par défaut.
- Tableau : `DataTable` en mode serveur (`useDataTable`), pagination par pages. Cartes :
  `useInfiniteQuery` sur la même route `GET /api/v1/properties` (mêmes recherche, filtres et tri), page
  suivante au passage d'une sentinelle (`IntersectionObserver`). Changer de vue garde recherche et filtres.
- Mettre en ligne un bien sans photo est refusé par l'API (409) : l'interrupteur revient en arrière et le
  toast d'erreur affiche la raison.

## Points ouverts

- Côté API : une liste **allégée** (la couverture seule, pas toutes les photos signées) et les **libellés**
  du type et de la catégorie (la liste ne rend que leurs ids).
- Tri en vue cartes (pas de menu « Trier par » dessiné) et sélection multiple en vue cartes : non dessinés, **donc absents** de la vue cartes du code (23/10/2026) ; les cartes se trient par les derniers ajoutés.
- Actions groupées d'état (« Rendre disponible / indisponible », « Rendre visible », « Masquer ») : **demandées le 23/10/2026, faites
  dans le code, pas dessinées** (la frame de sélection des biens n'existe pas) — cf. `decisions/liste-des-biens.md`.
