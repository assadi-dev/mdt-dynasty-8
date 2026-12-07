# Catalogue des biens (`/properties`) — plan de construction

Frame `cD4Ck` (« Dynasty 8 - Properties V4 »), note de spec `lRjmI` (Spec Catalogue V4), notes
transverses `r7JYm` (Points ouverts & manques V4) et `OFMGQ` (Spec Footer V4, identique à l'accueil).
Palette / typo / grille / navbar : voir `maquette/design-tokens-v4.md` et
[accueil-catalogue.md](accueil-catalogue.md) §3 — même système, rien à redéfinir ici.

**Statut : plan établi le 04/11/2026. La connexion au MCP pencil s'est coupée en cours de relevé**
(structure et les 3 notes de spec récupérées ; le texte exact des champs de filtre et de l'en-tête
n'a pas pu être relu nœud par nœud — cf. §9, à revérifier avant de coder).

**Mise à jour du 06/11/2026 — page construite** (sans relecture de la frame : MCP pencil déconnecté, cf. §9 et §11) :
en-tête + compteur, panneau de filtres avec « Trier par », grille de `PropertyGalleryCard` en défilement infini, pied de
liste, états vide / erreur / chargement ; lecture publique `GET /api/v1/properties/catalog`. Choix techniques :
[decisions/catalogue-des-biens.md](../../decisions/catalogue-des-biens.md). Ce qui suit est le plan d'origine, à lire avec
le §11.

**Mise à jour du 04/11/2026** (historique) : la route `/properties` existe, en **page vide** (titre et texte), à `app/(public)/(catalog)/properties/page.tsx` —
dans le groupe `(catalog)` pour recevoir la navbar et le pied de page du layout (le §10 la plaçait à `app/(public)/properties/`). « Tout voir » de la
Galerie de l'accueil y mène (cf. [accueil-catalogue.md](accueil-catalogue.md) §14). Le reste du plan (filtres, grille infinie) est à construire.

**Mise à jour du 23/11/2026 — thème « dynasty »** : la page existe aussi dans le thème vert, jaune et encre, variante C « Forêt » **retenue** : navbar et pied de page en îlots verts, « Espace membre » seul bouton plein (jaune),
boutons ronds des cartes disponibles et « Haut de page » en jaune à flèche encre, filtres en contour vert, sans surlignage derrière « Biens ». Trame Open Design `catalogue-biens-dynasty-foret.html`, capture
`images/catalogue-biens-dynasty-foret-v4.png`. Cf. [palette-dynasty.md](../palette-dynasty.md) et `decisions/theme-dynasty.md`.

## 1. Rôle de la page

Liste **l'intégralité des biens catalogués** (par opposition au teaser de l'accueil). D'après
l'utilisateur, l'ensemble provient de ce qui est défini comme « catalogué » depuis la page BO
**Catalogue** (`/dashboard/manage-catalog`, `APP_PAGES.manageCatalog`). Cette page BO est aujourd'hui
un **stub** (`<div>Catalogue</div>`,
`app/(private)/dashboard/(entreprise)/manage-catalog/page.tsx`) : la règle exacte (quel champ fait
qu'un bien est « catalogué » — `isOnline` seul, ou une appartenance à une catégorie de la Galerie —
cf. `features/gallery` prévue dans `convention-code-metier.md`) reste à trancher avec l'utilisateur
avant de brancher l'API réelle de cette page.

Demandé explicitement : **défilement infini**, pas de pagination à boutons — cohérent avec la
maquette, qui ne dessine qu'un compteur de résultats (`GUmzs` « Scroll Status »), aucun contrôle
précédent/suivant (cf. §4).

**Mise à jour du 07/12/2026** : des **liens de pages** numérotés sont ajoutés sous le compteur, pour le référencement. Le
défilement infini reste la façon de parcourir le catalogue (cf. `decisions/referencement.md`).

## 2. Structure du frame (`cD4Ck`, 1440×3293)

| Frame | Contenu |
|---|---|
| `c1sWkV` Nav Band + `DE8Px` Glass Nav Bar | même navbar que l'accueil, **état par défaut** (ni compact ni sticky), lien **« Biens »** actif (chip or) au lieu d'« Accueil » |
| `snqcZ` Page Header (`zJE3Y` Header Text, `OLBEH` Meta) | eyebrow « LE CATALOGUE » + titre 2 tons (52/300 + 54/500 italique) ; compteur total + sous-total disponible à droite |
| `gee5a` Filter Section (`Zb8gZ` Filter Panel) | panneau distinct (fond `surface-1`, radius 8, liseré or/20) — plus de poids visuel que la barre inline de la Galerie homepage |
| `lqBKR` Results Section | 4 rangées de cartes (`cu93f`, `m3Fdb`, `s6Sp7y`, `UObTi` — cette dernière à 979px de large, donc incomplète) + `s7jwdZ` Loading Row (rangée squelette) |
| `GUmzs` Scroll Status | compteur de résultats, **pas de boutons de pagination** |
| `kQuzA` Footer (`w4Be01`, `T9zlOY`) | copie exacte du Footer de l'accueil |

## 3. Filtres — un cran au-dessus de la Galerie homepage

**Mise à jour du 04/11/2026** : la barre de la Galerie de l'accueil mène ici avec ses filtres dans l'URL : `/properties?search=…&typeId=…&isAvailable=true|false`
(les noms de `listPropertiesSchema` ; cf. [accueil-catalogue.md](accueil-catalogue.md) §14). Cette page devra les lire à l'ouverture.
**Mise à jour du 05/11/2026** : les filtres de l'accueil sont regroupés dans un menu « Filtres » et une liste **« Catégorie »** s'y ajoute (catégories de biens visibles) :
l'URL porte aussi `categoryId`, que `listPropertiesSchema` accepte déjà. « Catégorie » y est
devenu « Type de bien » côté accueil ; le filtre « Catégorie » de cette page reste à décider.

Mêmes champs que `GalleryFiltersBar` (recherche, Catégorie, Disponibilité, bouton Valider) **+ un
select « Trier par »** en plus, même style. Point resté ouvert dans la note `lRjmI` elle-même : filtrage
**instantané** ou seulement **au clic sur Valider** ? Le bouton suggère la 2ᵉ option, ce qui implique
de produire un état « chargement » et un état « aucun résultat » qui n'existent pas dans la maquette
(cf. §7).

→ Composant `CatalogFiltersBar`, qui **étend** `GalleryFiltersBar` (ajoute le tri) plutôt que de le
dupliquer — à revoir au moment de coder si une extraction commune vaut le coup ou si les deux
diffèrent trop pour ça.

## 4. Grille de résultats — défilement infini

- Cartes **identiques à la Galerie homepage** (`PropertyGalleryCard`, 313×400, panneau pilule 74/37,
  badge disponible/indisponible) mais en **grille pleine 4 colonnes**, pas groupées par catégorie avec
  « Tout voir ». Dernière rangée incomplète → cases vides, **pas d'étirement des cartes**.
- **Pas de prix ni de surface sur la carte** — aligné sur la décision déjà prise en Galerie homepage,
  mais la note la marque explicitement « à reconfirmer » pour cet écran précis : c'est l'écran de
  consultation exhaustive (pas un teaser), et l'ancienne V1 affichait prix + statut meublé/vide sur
  chaque carte. **À trancher avec l'utilisateur avant de coder la carte de cette page.**
- **Infini, pas de pagination à boutons** : reprendre tel quel le pattern déjà en place côté BO —
  `hooks/use-infinite-sentinel.ts` (sentinelle `IntersectionObserver`, 400px de marge, racine de
  l'app, **réutilisé en l'état, pas déplacé**) + un `useInfiniteQuery` (TanStack Query), sur le modèle
  de `app/(private)/dashboard/(entreprise)/properties/hooks/use-fetch-property-infinite-collection.ts`
  (vue cartes du BO, `?vue=cartes`). **Rien de nouveau à installer.** Le hook qui combine les deux pour
  le catalogue public part dans `app/(public)/catalog/hooks/` (§5) puisque la fiche bien (galerie
  photo, biens similaires) pourra en avoir besoin aussi.
- Rangée de chargement (`s7jwdZ`) = squelettes aux dimensions exactes des cartes (313×400), pas de
  spinner — même règle que partout ailleurs dans le projet (`decisions/loader-spinner.md`).

## 5. Composants — la décision de partage de l'accueil est à revoir

Cette page confirme qu'un **2ᵉ écran** réutilise les mêmes briques que l'accueil : la carte Galerie,
son badge de statut, ses pastilles d'attribut (si retenues après la décision prix/surface du §4), la
navbar et le footer, et le motif en-tête (eyebrow + titre 2 tons).

→ **Décision d'architecture (demandée par l'utilisateur, mise à jour d'[accueil-catalogue.md](accueil-catalogue.md)
§5/§10)** : ces composants partent dans **`app/(public)/catalog/`** — dossier sans `page.tsx` (donc
sans route), commun aux trois pages publiques (`/`, `/properties`, `/properties/[id]`) — et non dans
`components/shared/` (réservé au reste de l'app, surtout le BO : `components/shared/Properties/` est
un tout autre langage visuel — prix, type/catégorie/quartier, menu « ⋮ »). Restent locaux à chaque
page : `HeroSection`, `SelectionSection` / la carte vedette (propres à l'accueil), `CatalogFiltersBar`
(propre à ce catalogue).

Composants concernés par le partage (dans `app/(public)/catalog/components/`) : `SectionHeader`,
`Eyebrow`, `AttributePill`, `StatusBadge`, `PropertyGalleryCard`, `GlassNavbar` (+ `UtilityLine`,
`MobileNavMenu`), `CatalogFooter`. Le hook de défilement infini (§4) va dans
`app/(public)/catalog/hooks/`, puisque la fiche bien en aura potentiellement besoin aussi (galerie de
photos, biens similaires).

## 6. Données et API — même trou que l'accueil, en pire

- Aucune lecture publique des biens n'existe (`PropertiesServicesImpl` exige `property:read`
  partout) — prérequis déjà noté pour l'accueil (Galerie/Sélection), commun aux deux pages.
- Cette page a en plus besoin du **tri** et d'une pagination adaptée à l'infini (curseur/offset) : à
  voir si la pagination page/pageSize classique de `convention-api.md` §5 suffit telle quelle (comme
  pour la vue cartes BO) ou si elle doit être adaptée pour un `useInfiniteQuery` public.
- La définition de « bien catalogué » (§1) doit être tranchée avant de brancher le filtre racine de la
  requête.

## 7. Points ouverts transverses (note `r7JYm`, valables pour toute la maquette V4, pas que cette page)

Repris ici pour ne pas les re-découvrir page par page (certains recoupent les points déjà notés dans
`accueil-catalogue.md` §9, listés une seule fois) :

- **2 langages de bouton** (pilule pleine vs rectangle filaire radius 2 vs pilule filaire proposée en
  Galerie) → la note recommande UN principal (pilule pleine) + UN secondaire (pilule filaire), radius 2
  réservé aux visuels éditoriaux, jamais aux boutons.
- **Radius des visuels incohérent** : 2 en Sélection vs 8 en Galerie pour le même type d'objet (photo
  de bien) → à unifier.
- **3 crèmes quasi identiques** (`#F2ECE1`, `#F4EFE6`, `#FFF1ED`) et 7 gris de texte → 3 gris suffisent.
- **Carte indisponible, bouton cloche** : capture de lead — modale e-mail ? formulaire ? Parcours
  complet non spécifié, à concevoir avant de coder cet état.
- **Bandeau Manifeste / À propos** : présent en V3, absent en V4 — signalé comme « seul écran majeur
  manquant » par la note elle-même ; à confirmer avec l'utilisateur si à réintégrer.
- **Mobile** : aucun artboard < 1440 dessiné sur l'accueil ni sur ce catalogue, seule la section
  Décorateurs décrit son repli — à dessiner avant l'intégration mobile de ces deux pages.
- **Performance** : la page empile des `backdrop-blur` (nav, badges, panneau de chaque carte — coûteux
  au scroll mobile, prévoir un repli sans flou sous 768px) ; prévoir `next/image` + AVIF dès le départ.
- **Modèle de données à vérifier** : chaque bien doit exposer nom, ville, catégorie, statut + échéance,
  surface, niveaux, équipements, **décorateur assigné**, prix mensuel, visuel principal, galerie, slug
  — le champ « décorateur assigné » notamment n'est pas confirmé dans le schéma `properties` actuel
  (pas bloquant pour cette page, qui n'affiche pas ce détail ; bloquant pour la fiche bien).

## 8. Footer

Identique à celui de l'accueil (`CatalogFooter`, réutilisé tel quel — voir `accueil-catalogue.md` §10
et la note `OFMGQ`) : bloc horaires (synchronisé avec la ligne utilitaire du hero, même source de
donnée, jamais deux textes en dur), bloc marque centré, barre légale. Aucune variante pour cette page.

## 9. À revérifier visuellement (connexion pencil interrompue en cours de relevé)

La connexion au MCP pencil s'est coupée avant de lire le texte exact des nœuds "Header Text", "Meta",
"Filter Panel", les cartes des rangées et "Scroll Status". La description ci-dessus vient de la note de
spec `lRjmI` (fiable et détaillée) mais **pas d'une lecture directe des nœuds texte** pour cette page —
contrairement à l'accueil, où chaque libellé a été relu un par un. À revérifier avant de coder :
libellés exacts de l'en-tête, du select « Trier par » et du compteur de résultats.

## 10. Où dans le code (une fois codé)

| Fichier / dossier | Contenu prévu |
|---|---|
| `app/(public)/properties/page.tsx` | Server Component, rend `<PropertiesCatalogPageClient>` |
| `app/(public)/properties/components/` | `CatalogFiltersBar`, grille infinie, rangée squelette (propres à cette page) |
| `app/(public)/properties/services/`, `mocks/` | appels API (sur mock tant que la lecture publique des biens n'existe pas) |
| `app/(public)/catalog/components/` *(nouveau, sans route)* | `PropertyGalleryCard`, `StatusBadge`, `AttributePill`, `SectionHeader`, `GlassNavbar`, `CatalogFooter` — partagés avec l'accueil et la fiche bien (§5) |
| `app/(public)/catalog/hooks/` *(nouveau)* | `use-infinite-sentinel`-like hook + `useInfiniteQuery`, partagé (§4) |

Frames liées : [[accueil-catalogue]] (même système, même navbar, mêmes cartes Galerie),
`maquette/design-tokens-v4.md`.

## 11. Ce qui est codé (06/11/2026)

| Point du plan | Décision prise |
|---|---|
| §1 / §6 « bien catalogué » | **tranché** : en ligne, non supprimé, **avec au moins une photo active** (la règle des biens d'exception et de la Galerie, posée en SQL). Aucune appartenance à la Galerie exigée. |
| §3 filtres | panneau `CatalogFiltersPanel` (fond `surface-1`, rayon 8, liseré or/20, intitulés visibles) ; mêmes champs que la Galerie (`PropertyFiltersFields`, **extrait et partagé**, la barre de la Galerie l'utilise) + « Trier par » ; appliqués **au clic sur « Valider »** (ou Entrée), état dans l'URL (`search`, `typeId`, `categoryId`, `isAvailable`, `orderBy`, `orderDirection`). Le filtre « Catégorie » est gardé. |
| §4 carte | `PropertyGalleryCard` telle quelle : **ni prix ni surface** (décision reconduite). Grille 4 / 3 / 2 colonnes (`xl` / `sm` / base : **deux colonnes dès le mobile, trois dès `sm`** depuis le 11/11/2026, même grille que la Galerie de l'accueil), dernière rangée incomplète laissée vide. |
| §4 infini | `useInfiniteQuery` + `useInfiniteSentinel` (réutilisé tel quel) sur le pied de liste ; pages de 12. Rangée de chargement = squelettes aux dimensions des cartes (`PropertyGalleryCardSkeleton`, partagé avec la Galerie). Le hook infini reste dans la page (`properties/hooks/`) : la fiche bien n'en a pas encore besoin. |
| §6 API | `GET /api/v1/properties/catalog`, publique, pagination `page` / `pageSize` classique, tri `createdAt` / `name` (jamais par prix), `availableTotal` en plus du `total`. |
| §7 mobile | pas d'artboard : repli maison — **deux colonnes de cartes sous `sm`, trois de `sm` à `xl`** (écart resserré sous `sm`, nom des biens tronqué, cartes au rapport 313 × 400 sous `xl`), barre de filtres en colonne sous `sm` (recherche, puis « Filtres » pleine largeur) puis sur une rangée, aucun `backdrop-blur` ajouté. |

**Libellés non vérifiés sur la maquette** (tous dans `constants/catalog.ts`, `CATALOG.properties.*`, un seul endroit à
corriger) :

- en-tête : eyebrow « Le catalogue », titre « Tous nos » + « Biens » (repris de la page vide) ;
- compteur : « 41 » (chiffre en grand) + « biens », puis « dont 28 disponibles » / « aucun disponible » ; les deux suivent
  les filtres ;
- tri : intitulé « Trier par », choix « Plus récents » (défaut), « Plus anciens », « Nom, de A à Z », « Nom, de Z à A » ;
- pied de liste : « 12 biens affichés sur 41 », « Les 41 biens sont affichés », « Chargement des biens suivants… » ;
- états inventés (absents de la maquette) : « Le catalogue se prépare », « Aucun bien ne correspond » + « Effacer les
  filtres », « Impossible de charger la suite. » + « Réessayer » ;
- intitulés visibles au-dessus des champs du panneau (« Rechercher une adresse », « Type de bien »…) : choix de mise en page,
  pas relu sur `Zb8gZ`.

**Mouvement : fait le 06/11/2026** (cf. `decisions/catalogue-des-biens.md`, « Mouvement » : animations CSS, un seul observateur pour la grille). Liste de départ, toute traitée : cascade d'entrée de l'en-tête
(`CatalogHeader` : eyebrow, deux moitiés du titre, compteur `[data-catalog-count]`) et du panneau (`CatalogFiltersPanel`) ;
entrée échelonnée des **nouvelles** cartes à chaque page (`li[data-catalog-card]`, clé = id du bien, les cartes déjà là ne
remontent pas) ; transition squelette → contenu (`[data-catalog-loading]`) ; compteur qui défile
(`[data-catalog-count]`) ; atténuation pendant le changement de filtres (aujourd'hui `opacity-50` sur la grille) ; pied de
liste `[data-catalog-status]`. Le tout sous `prefers-reduced-motion`.

## 12. Filtres dans un popover (11/11/2026)

Écart **voulu** avec la trame `Zb8gZ` (qui montre quatre listes et « Valider » en une rangée) : sur demande, la barre ne garde
que la recherche et un bouton **« Filtres »**, et les listes (type de bien, catégorie, disponibilité, tri) passent dans un
**popover** avec « Réinitialiser » et « Appliquer » (or). Pas de trame dans la maquette : à dessiner si elle doit refléter la page.
Détail et comportements : `decisions/catalogue-des-biens.md`, « Filtres ».
