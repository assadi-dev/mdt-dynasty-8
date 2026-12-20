# Accueil du catalogue (Home V4 Premium) — plan de construction

Frame `a6sFds` (« Dynasty 8 - V4 Premium ») dans `pencil-new.pen`, notes de spec `jSpjw` (Hero),
`xzD3f` (Sélection), `WqN7D` (Galerie), `IJTeJ` (Décorateurs), `wCrk0` (Système — tokens & règles).
Palette/rayons/ombres déjà détaillés dans `maquette/design-tokens-v4.md`, non répétés ici.

**Statut : plan établi le 04/11/2026.** L'écart de code du §2 est corrigé (`/` sert désormais
`app/(public)/page.tsx`, un placeholder en attendant les sections). Prochaine étape : construire
section par section, dans l'ordre du §4, en commençant par Nav + Hero.

## 1. Ce qui existe déjà (à ne pas recréer)

- **Thème lux** (`.theme-lux`, couleurs, rayons, ombres, scrims) déjà implémenté dans `app/globals.css`
  et posé par `app/(public)/layout.tsx` — cf. `maquette/design-tokens-v4.md` §3-5.
- **Carrousel** : `components/ui/carousel.tsx` (shadcn, Embla) + `embla-carousel-react@8.6.0` déjà
  installés. **Pas de Swiper à ajouter.**
- **Animations d'entrée** : `motion` (pkg) + `Reveal` / `RevealItem` (`components/shared/Motion/`)
  déjà disponibles pour les cascades au scroll.
- **Page déclarée** : `APP_PAGES.catalog` existe déjà (`label: "Catalogue"`, `path: "/"`).
- **Décorateurs** : `DecoratorsServicesImpl.collections` est déjà **public** (aucune session requise) —
  prêt à brancher tel quel.

## 2. Écart avec le code actuel, à corriger avant toute section

**Fait le 04/11/2026.** `app/page.tsx` (racine, **hors** du groupe `(public)`) ne fait que `redirect(APP_PAGES.dashboard.path)` :
la page n'a donc ni le thème `theme-lux`, ni le garde-fou `redirectIfNoAdminAccount` du layout public.

→ Supprimer ce redirect, **déplacer la page sous `app/(public)/page.tsx`** (Server Component qui rend
`<CatalogPageClient>`). Ce qui est **propre à cette page** (`HeroSection`, `SelectionSection`…) se
range directement sous `app/(public)/`, au même niveau que `connexion/` — la racine du groupe EST le
dossier de la page `/` (convention-code.md). Ce qui est **partagé avec `/properties` et la fiche bien**
part dans `app/(public)/catalog/` (§5) : décision d'architecture du 04/11/2026, qui remplace le
`components/shared/Catalog/` envisagé plus haut dans ce document.

## 3. Système : typographie, couleurs, grille, navbar

### Typographie — 2 familles seulement (nouveau pour le projet, qui n'a que Geist aujourd'hui)

| Famille | Variable | Poids | Usage |
|---|---|---|---|
| Cormorant Garamond | `--font-lux` | 300, 400, 500 + italique 400/500 | titres, noms de biens, prix |
| Jost | `--font-lux-body` | 400, 500, 600 | nav, labels, corps, boutons, méta |

À charger via `next/font/google` dans `app/layout.tsx`, aux côtés de Geist (conservé pour le BO),
variables scopées comme le reste des tokens lux. **Aucun import Google Fonts parasite trouvé dans
`globals.css`** — la note système `wCrk0` redoutait 12 familles inutiles à nettoyer, ce n'est pas le cas
dans ce repo. Échelle de tailles détaillée (Hero 62/86, titres de section 54+56, etc.) : reprendre
`wCrk0` §3 telle quelle, pas à retranscrire.

### Couleurs — déjà en place, rien à créer

Vérifier simplement, au moment de coder, que `lux-surface-3`, `lux-text-disabled` et `lux-stone`
(ajoutés après la première rédaction du design system) sont bien dans `app/globals.css`.

### Navbar — Option B (barre flottante verre), déjà la version retenue dans le frame

- Ligne utilitaire au-dessus (`iRCq4`), **non sticky**, disparaît au scroll : horaires
  (« AGENCE OUVERTE 21H30 — 00H00 · 7J/7 »), téléphone, switch FR/EN.
- Barre verre (`XiRtS`) : logo, liens **Accueil / Biens / Décorateurs / Services / Journal**, puis
  « Espace membre » et un CTA plein « PRENDRE RENDEZ-VOUS ». 48px de marge latérale, 88px de haut,
  radius 44, fond `lux-ink/65` + `backdrop-blur-lux-lg` + liseré `lux-gold/20`.
- Au scroll : sticky, se réduit à 68px, marge 24px, fond à 85%, transition 300ms.
- Lien actif : chip or (`gold/14` fond, `gold/24` bordure) ; les autres passent en crème + chip en
  fondu au survol.
- Menu mobile plein écran déjà esquissé à part : frame `yHNuS` (« NAV Option C »), base à reprendre
  sous 768px.

### Grille

- Artboard 1440, contenu **1312px**, gouttière 64 → `max-w-[1312px] mx-auto px-16` sur chaque section.
- Rythme vertical : **104px haut / 110px bas** par section (la section Sélection a l'inversion 110/104
  dans la maquette — à normaliser en 104/110 à l'intégration, cf. `wCrk0` §1).
- Décorateurs : **pas** de padding droit, `overflow: hidden`, la piste déborde volontairement de 112px.

## 4. Découpage en sections — ordre d'attaque proposé

| # | Section | Frames | Contenu | Données |
|---|---|---|---|---|
| 1 | Nav + Hero | `AzNTe`, `XiRtS`, `iRCq4`, `JlQfK`, `u1PeK` | vidéo plein écran + scrims, navbar, accroche « Bienvenue dans l'Art de l'Adresse », CTA scroll à anneaux (le badge « 312 biens disponibles » de la maquette est **retiré**, 11/11/2026) | statique (texte + vidéo) |
| 2 | Sélection | `M7QSV4`, `r8AqR`, `oj8l4` | mosaïque : 1 bien vedette (656×620) + 4 vignettes en 2 colonnes décalées (330/266) | **mock** (pas de feature `featured-properties`) |
| 3 | Galerie | `WMevK`, `bj9Qx`, `qs0W7` | 3 catégories dessinées (Villas & Domaines, Penthouses & Duplex, Maisons de ville), 4 biens/catégorie + « Tout voir », barre de filtres (recherche + 2 select + Valider) | **mock** (pas de lecture publique des biens) |
| 4 | Décorateurs | `hSAsy`, `C9Nvb`, `e29ZWu` | intro fixe 360px + piste de 4 portraits qui déborde (carrousel) | **réel dès le départ** (`decorators.collections` public) |
| 5 | Footer | `n8K8MQ`, `F6b6UN`, `IcQyn` | bloc horaires, marque + accroche, liens légaux, retour en haut | statique |

## 5. Composants réutilisables identifiés

| Composant | Utilisé par | Remarque |
|---|---|---|
| `SectionHeader` | Sélection, Galerie, Décorateurs (variante sans sous-titre : Footer « Horaires ») | eyebrow + titre 2 tons Cormorant (normal puis 500/italique) + sous-titre facultatif ; c'est le motif le plus répété de la page |
| `Eyebrow` | Hero + toutes les `SectionHeader` ci-dessus | filet(s) or + libellé Jost majuscule 11px — texte normal en code, `uppercase` CSS (accessibilité, cf. `wCrk0` §3) |
| `AttributePill` | carte vedette Sélection (Meublé / Non meublé, Coffre) | reste affichée même à l'état « non meublé » (grisée) ; masquée seulement si pas de coffre |
| `StatusBadge` | cartes Galerie (DISPONIBLE / RÉSERVÉ / LOUÉ) | 2 états visuels : verre or (disponible) vs verre rouge clignotant (indisponible, + image N&B) |
| `ArrowButton` (rond or) | scroll CTA hero, prev/next Galerie (si pagination), flèches Décorateurs, retour en haut footer | même motif rond répété 4 fois → bon candidat |
| Cartes de bien — **3 variantes distinctes**, pas un seul composant : `FeaturedPropertyCard`, `PropertyThumbnailCard`, `PropertyGalleryCard` | Sélection (vedette + vignette), Galerie (pilule) | partagent le voile (`bg-scrim-card` déjà en utilitaire), `AttributePill` et `StatusBadge` ; pas davantage |
| `DecoratorCard` | piste Décorateurs | portrait + nom + accroche italique sous l'image (pas en surimpression, contrairement aux cartes de biens) |
| `DecoratorsCarousel` | section Décorateurs | enrobe le `Carousel` shadcn/Embla (§6) |
| `GlassNavbar` + `UtilityLine` + `MobileNavMenu` | nav de toute la page | comportement sticky à coder (pas dans Embla ni Motion fournis) |
| `CatalogFooter` | bas de page | bloc horaires + marque + liens légaux + retour en haut |
| `GalleryFiltersBar` | Galerie | **composition** de composants shadcn existants (`Input`, un select/`combobox`, `Button`) — pas un nouveau composant générique |

**Mise à jour du 04/11/2026** : la page `/properties` (catalogue complet, cf.
[catalogue-biens.md](catalogue-biens.md)) et la fiche bien (`/properties/[id]`, cf.
[fiche-bien-catalogue.md](fiche-bien-catalogue.md)) réutilisent déjà `PropertyGalleryCard`,
`StatusBadge`, `AttributePill`, `SectionHeader`/`Eyebrow`, `GlassNavbar` et `CatalogFooter`.

**Décision d'architecture (demandée par l'utilisateur, remplace la proposition `components/shared/
Catalog/` ci-dessus)** : tout ce qui est réutilisable entre les pages du catalogue public (cards,
hooks de défilement infini, nav, footer, types…) part dans
**`app/(public)/catalog/`** — un dossier **sans `page.tsx`**, donc sans route (même logique que
`hooks/`/`components/` d'une page, convention-code.md), qui sert de zone commune aux trois pages
publiques (`/`, `/properties`, `/properties/[id]`) plutôt que le `components/shared/` global de
l'app (réservé au reste du projet, surtout le BO). Restent locaux à chaque page : `HeroSection`,
`SelectionSection`, `FeaturedPropertyCard`, `PropertyThumbnailCard`, `DecoratorCard`,
`DecoratorsCarousel` (accueil), `CatalogFiltersBar` (catalogue), `PropertyPhotoViewer` (fiche bien) —
rien de tout ça n'est partagé par 2 pages aujourd'hui.

## 6. Carrousel — décision

**Réutiliser le `Carousel` shadcn déjà installé** (`components/ui/carousel.tsx`, Embla
`embla-carousel-react@8.6.0`) : pas de Swiper à ajouter au projet.

- Seul usage sur cette page : la piste Décorateurs (défilement tactile libre + snap par carte,
  flèches qui avancent de 274px en 400ms). Options Embla : `dragFree: true`, `align: "start"`.
- Habillage entièrement custom (flèches rondes or de la maquette, pas les flèches par défaut shadcn) →
  wrapper `DecoratorsCarousel` autour du `Carousel` partagé, pas une copie du composant.
- Sélection et Galerie sont des grilles statiques (pas de carrousel) : rien d'autre à équiper.

## 7. Données et API — prérequis avant de brancher le réel

- **Décorateurs** : déjà public, prêt à brancher directement dès la section 4.
- **Biens (Sélection + Galerie)** : **aucune lecture publique n'existe aujourd'hui** —
  `PropertiesServicesImpl` exige `property:read` sur toutes ses méthodes. Il faudra une méthode
  publique (même esprit que `decorators.collections` / `isPublicPhoto`), filtrée `isOnline = true`,
  avant de brancher la Galerie et la Sélection sur l'API réelle.
- **« Biens d'exception »** (5 biens, ordre fixe, section Sélection) : la feature `featured-properties`
  n'existe pas encore dans le code (seule une page BO est en cours). En attendant : construire la
  section sur un `mocks/` typé (convention projet : données fictives dans leur propre `mocks/`, jamais
  en dur dans un composant), bascule vers l'API réelle plus tard sans changer la forme.
- **Galerie** (catégories × biens, filtres catégorie/disponibilité/recherche) : idem, sur mock en
  attendant la lecture publique.

## 8. Responsive

Aucun palier n'est dessiné sauf Décorateurs ; à valider à l'usage, proposition de la note système
(`wCrk0` §9) :

| Largeur | Règle |
|---|---|
| ≥1440 | maquette telle quelle, contenu figé à 1312 |
| 1024–1439 | gouttières 40, cartes en 3 colonnes, hero 100vh conservé, titres −15% |
| 768–1023 | 2 colonnes, panneau pilule conservé (nom en 20px), filtres empilés sur 2 lignes |
| <768 | 1 colonne (carte 4:5 pleine largeur), nav → menu plein écran (`yHNuS`), ligne utilitaire masquée, hero 40/52, carrousels pleine largeur avec snap, filtres dans un tiroir |

## 9. Points ouverts

- **Deux langages de bouton coexistent** dans la maquette (pilule or pleine vs rectangle filaire
  radius 2, fiche bien) : à trancher avant d'intégrer un bouton (note `wCrk0`, non résolu).
- **Switch FR/EN** dessiné dans la ligne utilitaire, alors que tout le projet est en français
  (`CLAUDE.md`) et qu'aucune infra i18n n'existe : à clarifier (décoratif pour l'instant ? vraie
  intention de traduire le catalogue public ?) avant de le coder comme un vrai contrôle
  (`aria-pressed`, pas deux `<span>`, cf. `wCrk0` §8).
- **Liens de nav sans destination connue** : « Services » et « Journal » ne correspondent à aucune
  page ni feature existante ; « Espace membre » (→ `/connexion` ?) et « PRENDRE RENDEZ-VOUS » (aucune
  feature de prise de rendez-vous) à clarifier avec l'utilisateur avant de les coder en lien réel.
- **Pas de fiche publique** pour un bien ni pour un décorateur aujourd'hui : les « liens fiche » de
  Sélection / Galerie / Décorateurs n'ont pas de destination encore — pages à construire séparément,
  hors du périmètre de cet accueil.
- **États absents de la maquette à produire quand même** : liste vide, erreur de chargement image,
  squelettes aux dimensions exactes des cartes, focus clavier visible partout — cf. `wCrk0` §6 et §8.
- La note système situe le code dans `src/app/(catalogue)/...` : **ne pas suivre**, ça ne correspond
  pas à l'arborescence réelle du projet (`app/(public)/...`, §2 ci-dessus).

## 10. Où dans le code (une fois codé)

| Fichier / dossier | Contenu prévu |
|---|---|
| `app/(public)/(catalog)/page.tsx` | Server Component : une suite de sections autonomes (`<HeroSection />`, `<SelectionSection />`…), pas de `<CatalogPageClient>` (cf. §13) |
| `app/(public)/components/catalog-page-client.tsx` | composant client racine de la page |
| `app/(public)/catalog/components/` | `GlassNavbar` (dès `lg`), `MobileNavbar` (sous `lg`, §17), `CatalogLogo`, `CatalogTabBar` (la barre du bas mobile, §16), `UtilityLine`, `MobileNavMenu`, `SectionHeader`, `Eyebrow`, `PropertyGalleryCard`, `StatusBadge`, `AttributePill`, `CatalogFooter` — partagés avec `/properties` et la fiche bien (§5) |
| `app/(public)/catalog/hooks/` | hooks communs aux pages du catalogue (ex. le défilement infini, cf. `catalogue-biens.md` §4) |
| `app/(public)/catalog/types/` | types communs (bien, décorateur, carte…) utilisés par plus d'une page publique |
| `app/(public)/components/hero/` | `HeroSection`, CTA scroll |
| `app/(public)/components/selection/` | `SelectionSection`, `FeaturedPropertyCard`, `PropertyThumbnailCard` |
| `app/(public)/components/gallery/` | `GallerySection`, `GalleryFiltersBar` |
| `app/(public)/components/decorators/` | `DecoratorsSection`, `DecoratorCard`, `DecoratorsCarousel` |
| `app/(public)/mocks/` | biens vedette + galerie, tant que `featured-properties` et la lecture publique des biens n'existent pas |
| `app/(public)/services/`, `hooks/` | appels API propres à cette page (décorateurs réel dès le départ, biens sur mock) |

Frames liées : [[pencil-reconnect]] (reconnexion du MCP), `maquette/design-tokens-v4.md` (tokens).

## 12. Vidéo de fond du Hero (04/11/2026)

`public/videos/hero.mp4` (4,4 Mo, 16,4 s, 1976 × 1080, 30 i/s, **sans son**) : la vidéo fournie par l'équipe (vue
de la terrasse, la caméra tourne autour de l'arcade), recompressée. L'original pesait 18,1 Mo, avec une piste audio
inutile (le fond est muet).

Recompression (`ffmpeg`, hors du dépôt) : H.264, `-preset slower -crf 28`, `yuv420p`, `-an`, `+faststart`,
**résolution et cadence inchangées**. Mesures contre l'original : PSNR 40,7 dB, SSIM 0,972 ; les crops à 100 %
de CRF 26, 28 et 30 ne se distinguent pas de l'original. À CRF 26 : 5,7 Mo (42,0 dB) ; à CRF 23 : 8,5 Mo. Sous le
voile d'encre à 50 % et la vignette, la perte n'est pas visible. Les premières et dernières images de la
vidéo sont très proches (écart de 33,6 dB, contre 13 dB entre deux images éloignées de 2 s) : la boucle ne saute
presque pas, avec un léger changement de teinte (le ciel un peu plus pâle au début, la mer un peu plus turquoise à
la fin).

L'affiche (`public/images/hero-poster.jpg`, 191 Ko) est la **première image de la vidéo** : l'arrivée de la vidéo ne
saute pas. **À refaire à chaque changement de vidéo** (`ffmpeg -i hero.mp4 -frames:v 1 -q:v 3 hero-poster.jpg`, depuis
l'original). Composant : `components/hero/hero-background.tsx`.

- **Sous `md` : ni image ni vidéo** (06/11/2026, demande du propriétaire) : le fond `lux-ink` et ses voiles seuls. Le poster
  est un `picture` dont la seule `source` n'existe qu'à partir de `md` (`getImageProps`) : un téléphone ne le télécharge
  pas (vérifié : aucune requête vers `hero-poster` ni `hero.mp4` à 390 px). **En mouvement réduit sur grand écran** :
  l'image seule, la vidéo n'est pas demandée (note `wCrk0` §10). La coupure « connexion lente » de la même note n'est pas
  faite. Pas de WebM non plus : sur la vidéo précédente, le VP9 pesait autant que le H.264 (3,6 Mo contre 3,4 Mo) ; non
  remesuré sur celle-ci.
- **Vidéo recompressée** (06/11/2026) : H.264 CRF 20, 1080p 24 i/s, sans piste audio ni timecode, 10,9 Mo (VMAF moyen 99,2
  contre l'original de 18,4 Mo). L'affiche, elle, date de l'ancienne vidéo : à refaire depuis la première image.
- **Voiles repris de l'export de la maquette** : encre à 50 %, vignette **radiale**, dégradé bas.
  `bg-scrim-hero-vignette` était linéaire (`design-tokens-v4.md` §2) : corrigé dans `globals.css`.
- **Vidéo à valider avant la mise en ligne** (droits et rendu final, note `wCrk0` §10).

## 11. Animation d'entrée du Hero (04/11/2026)

Une seule séquence au montage, 1,9 s, sans boucle (`app/(public)/(catalog)/components/hero/`,
calendrier dans `hero-entrance.ts`) : le titre monte **mot par mot** de derrière un masque, la seconde
ligne 0,3 s après la première, puis l'eyebrow s'ouvre depuis le centre, le sous-titre suit phrase par
phrase, puis le libellé du CTA ferme la marche par un fondu sobre (`Reveal`). *(Le badge « 312 biens disponibles · Mis à jour aujourd'hui » qui venait avant le CTA — un compteur statique, 312 en dur — a été retiré le 11/11/2026.)*

- **Par mot, pas par lettre** : le crénage et l'apostrophe de « l'Art » restent ceux de la police
  (écart mesuré avec l'ancien rendu : 0,03 px au plus), les espaces restent de vrais espaces (coupures
  sur mobile et nom accessible du `h1` inchangés).
- **Masque en `clip-path`, pas `overflow-hidden`** : sur un `inline-block`, ce dernier déplace la ligne
  de base. Ses marges négatives laissent passer ce qui déborde de l'interligne serré.
- **En CSS, plus en Motion** (07/12/2026, `hero-entrance.module.css`) : même enchaînement et mêmes durées, mais il démarre au
  premier affichage. Motion écrivait `opacity: 0` dans le HTML et ne le levait qu'après l'hydratation : sur un mobile lent,
  le haut de l'accueil restait vide plus de 5 s. Sans JavaScript, le texte est lisible sans réglage particulier.
- **`prefers-reduced-motion`** : plus de déplacement ni d'ouverture, il reste le fondu, au même moment.

## 13. Section Sélection — « Nos Biens d'Exception » (04/11/2026)

Frames `M7QSV4` (mosaïque), `r8AqR`, `oj8l4`, relevées dans l'export de la maquette (`pencil-new-export.html`, le MCP
Pencil étant déconnecté). Fond `lux-ink`, padding 104 haut / 110 bas (inversion de la maquette normalisée), contenu 1312 (`max-w-360`
+ gouttière 64). En-tête centré (`SectionHeader` : eyebrow à deux filets « Notre sélection », « Nos Biens » + « d'Exception » or italique,
sous-titre 580). **Mosaïque 620 de haut, écart 24** : grande carte 656 (rayon 8, contour `lux-gold/30`, voile `bg-scrim-hero-card`, étiquette
« Exclusivité Dynasty 8 », secteur, nom Cormorant 46, pastilles Meublé / Coffre, filet, accroche), puis deux colonnes de vignettes décalées
(330 + 266, puis 266 + 330 : 304 de large chacune), pied de vignette = le nom seul. Ordre du back-office : 1ᵉʳ = grande carte, 2ᵉ et 3ᵉ = colonne de
gauche, 4ᵉ et 5ᵉ = colonne de droite.

**Responsive** (proposition du §8) : `lg` (≥1024) mosaïque ; `md` (≥768) grande carte pleine largeur (520) puis vignettes en 2 × 2 (280) ;
dessous, une seule colonne (grande carte 480). Un nom trop long pour sa vignette est tronqué (« … »), comme le « Name Wrap » de la maquette. Moins de
cinq biens ne cassent rien : sans vignette, la grande carte prend toute la largeur ; **sans aucun bien, la section disparaît**.

### Comment la page lit les biens — hook + route publique, pas de server action

Décision (question du 04/11/2026 : « un hook qui fera appel aux biens, ou des server actions ? », sur une page publique) :

- **Hook TanStack Query (`useFetchFeaturedProperties`) sur une route `GET /api/v1/featured-properties` publique.** C'est la convention du projet
  (`convention-requetes.md` : les lectures passent par une route API, « on n'en crée pas de nouvelles server actions pour lire ou écrire une
  ressource ») et ce qui convient à une lecture publique : une server action est un `POST`, sans cache HTTP, exécutée une à la fois,
  et reste un point d'entrée public qu'il faut protéger comme une route sans en offrir les avantages (cache `Cache-Control`/CDN, `curl`, relecture après
  erreur). Une route `GET` se met en cache et se teste.
- **Préchargement côté serveur** (`SelectionSection`, composant serveur : `prefetchQuery` + `HydrationBoundary`) : pour une page publique, les biens sont dans le HTML reçu
  (référencement, aucun squelette, aucun saut de mise en page), et le hook les relit dans le cache sans requête (`staleTime` 60 s du client de
  requêtes). Vérifié : le HTML de `/` contient les cinq noms avant tout JavaScript (test e2e). `prefetchQuery` n'échoue jamais : si la lecture
  rate côté serveur, la section réessaie dans le navigateur.
- **La route est une projection publique** (`features/featured-properties/dto/schema.ts`) : nom, accroche, adresse, meublé, coffre, couverture.
  Ni prix, ni coordonnées, ni état interne ; uniquement des biens en ligne ; sans session, comme `decorators.collections`. Les photos sont lisibles sans
  compte (`isPublicPhoto` des biens en ligne).
- **Mock par défaut** : `USE_FEATURED_PROPERTIES_MOCK` est vrai tant que la route n'existe pas (`NEXT_PUBLIC_USE_FEATURED_PROPERTIES_MOCK=false` appelle la
  vraie). Photos de la maquette recompressées dans `public/mocks/properties/`.

**Passage au réel** (rien à changer dans les composants ni dans le hook) :

1. Créer `features/featured-properties/` (table des 5 biens et de leur ordre, `collections` public filtré `isOnline`, route `GET /api/v1/featured-properties`).
2. `selection-section.tsx` : `queryFn` appelle `FeaturedPropertiesServicesImpl.collections()` directement (une URL relative ne se résout pas côté serveur).
3. `mocks/` : retirer le drapeau, `featured-properties.api.ts` garde la voie réseau.
4. **Photos réelles** : leur adresse est `/api/v1/media?key=` ; `PropertyPhoto` la passe brute à `next/image` (`unoptimized`), car `next/image` refuse une adresse
   locale à paramètre sans `images.localPatterns`. À trancher alors : garder `unoptimized` ou déclarer le motif.
5. Lien vers `/properties/[id]` sur les deux cartes quand la fiche existe (aujourd'hui sans destination, cf. §9).

Composants partagés créés pour cette section : `SectionHeader`, `AttributePill`, `PropertyPhoto`, `RevealOnView` (cascade `Reveal` jouée à l'entrée dans l'écran) dans
`app/(public)/catalog/components/`, `VISIBLE_WITHOUT_JS` dans `catalog/lib/`. La Galerie et les Décorateurs les réutilisent.

### Un composant unique, activable (04/11/2026)

La Sélection est **un seul composant**, `SelectionSection` (`components/selection/selection-section.tsx`), et `page.tsx` ne connaît
que lui : c'est lui qui précharge ses biens (serveur) puis rend `SelectionContent` (client : en-tête, mosaïque, états). Retirer ou ajouter la
section, c'est une ligne dans `page.tsx` ; rien ne traîne (ni préchargement, ni requête). Pour la même raison, `CatalogPageClient` a disparu : la page
ne partage aucun hook client, chaque section est son propre îlot (écart assumé avec `convention-code.md` règle 6, dont le but est de ne pas
remonter `"use client"` plus haut que nécessaire).

- **Interrupteur** : `CATALOG_SECTIONS.selection` (`constants/catalog.ts`), lu par `isCatalogSectionEnabled("selection")`
  (`services/catalog-sections.utils.ts`, **async** dès maintenant). Désactivée, la section ne rend rien et ne lit aucun bien (vérifié sur la page :
  le HTML n'a plus ni la section ni les biens, le Hero et le pied de page restent). Le jour où le back-office pilote l'activation, seul le corps de
  `isCatalogSectionEnabled` change. Le Hero, la navbar et le pied de page ne s'éteignent pas.
- **Navbar et sections désactivées** : le lien « Biens » ne vise plus `#selection` depuis le 04/11/2026 (il mène à `/properties`, §14) : désactiver la Sélection ou la
  Galerie ne laisse plus de lien sans cible. « Décorateurs » ne vise plus non plus le repère `#decorateurs` : il mène à `/decorators` (§15).
- **Départ de la cascade** : quand le texte « Notre sélection » atteint **60 %** de la hauteur de l'écran (`TRIGGER_AT`, `triggerAt` de `RevealOnView`,
  85 % par défaut). À 85 %, la cascade se jouait avant que les cartes, ~300 px plus bas, entrent à l'écran. Mesuré en défilant : bureau 1440×900 et mobile
  390×844, elle part quand le texte est à ~53 % et la première carte est déjà visible (175 px / 136 px).
- **En-tête en cascade** : eyebrow, première moitié du titre, `accent`, sous-titre sont chacun un `RevealItem` `staggered` de `SectionHeader` (montée de 10 / 20 / 20 / 12 px), joués
  **avant** les cartes dans la même cascade (écart 0,15 s). Mesuré : les 9 éléments partent à 141, 291, 441, 591 (texte) puis 740, 891, 1041, 1190, 1340 ms (cartes), et la
  dernière carte est posée à 1,84 s. Hors d'une cascade, `SectionHeader` s'affiche tel quel (un `RevealItem` sans `Reveal` ancêtre ne masque rien) : la Galerie et les
  Décorateurs le reprennent dans leur propre `RevealOnView`. Les vignettes partent à 16 px (`THUMBNAIL_FROM`), la grande carte à 24 px.

## 14. Section Galerie — « Explorer par Catégorie » (04/11/2026)

Frames `WMevK` (section), `bj9Qx`, `qs0W7`, relevées dans l'export de la maquette (`pencil-new-export.html`, images retirées). Branche
`feat/accueil-galerie`. Fond `lux-ink-deep` (le `#100D0C` de la maquette, doublon normalisé), même rythme que la Sélection (104 haut / 110 bas,
contenu 1312). **Un composant unique, comme la Sélection** : `GallerySection` (`components/gallery/gallery-section.tsx`) est tout ce que
`page.tsx` connaît ; il précharge la galerie sans filtre côté serveur puis rend `GalleryContent` (client). Interrupteur
`CATALOG_SECTIONS.gallery` (`isCatalogSectionEnabled("gallery")`) : désactivée, elle ne rend ni ne lit rien (testé).

**Contenu.** En-tête à gauche (`SectionHeader align="start"`, eyebrow « La galerie », « Explorer par » + « Catégorie » or italique) et barre de filtres à
droite (recherche d'une adresse, Catégorie, Disponibilité, « Valider »). Puis une rangée par catégorie : rang « 01 », nom (Cormorant 28), « 24 biens
disponibles », filet, **« Tout voir »**, et quatre cartes 313 × 400 en grille (4 colonnes dès `xl`, **3 dès `sm`, 2 dessous** — 11/11/2026 : sous `xl` elles gardent le rapport 313 × 400 au lieu d'une hauteur fixe, `CARD_FRAME` de `catalog/lib/property-card-grid.ts`, partagé avec `/properties`, nom tronqué —, jamais étirées). Une cascade `Reveal` par
catégorie, qui part quand elle arrive à l'écran (une seule cascade jouerait les cartes du bas avant qu'on les voie).

**« Tout voir » → `/properties`** (`APP_PAGES.catalogProperties`, route publique, à ne pas confondre avec `manageProperties` du back-office). La page est
**vide pour l'instant** : titre « Tous nos Biens » et un texte (`app/(public)/(catalog)/properties/page.tsx`, dans le groupe `(catalog)` pour avoir la
navbar et le pied de page du layout — le §10 de `catalogue-biens.md` la plaçait hors du groupe, ce qui l'aurait privée du layout). Le lien ne porte pas la
catégorie : la page n'a pas encore de filtre à pré-remplir.

**État vide (`GalleryEmpty`)** : la maquette n'en dessine pas. Réutilise `ListEmpty` (déjà aux couleurs lux) et se présente sous forme de `status`.
Un seul cas : *aucune catégorie* (« La galerie se prépare »), sous l'en-tête et la barre de filtres (qui mène au catalogue complet : elle sert même sans catégorie).
Contrairement à la Sélection, qui disparaît sans bien d'exception, la Galerie garde son titre : c'est un repère de la navigation. Le cas « aucun bien ne
correspond aux filtres » n'est plus celui de l'accueil, qui ne filtre plus : il revient à `/properties`.

**Cartes.** `PropertyGalleryCard` et `StatusBadge` sont dans `app/(public)/catalog/components/` (partagés avec `/properties`, cf. §5). Disponible : contour
crème, badge verre or, panneau pilule or, flèche. Indisponible : photo en noir et blanc (`grayscale`), voile `bg-scrim-card-unavailable`, badge rouge dont le
point pulse (coupé en mouvement réduit), panneau neutre, nom atténué, cloche. **Le bouton rond de la carte est un lien vers la fiche du bien** (`/properties/[id]`,
`APP_PAGES.catalogProperty`), flèche pour un bien disponible comme cloche pour un bien pris : le parcours de la cloche (capture de lead) n'est pas dessiné, la
fiche est en attendant le seul endroit où il peut mener (`aria-label` « Voir la fiche de … »). La fiche est une **page vide temporaire**, comme `/properties` :
le même `PagePlaceholder` (`catalog/components/`), avec ses textes (`CATALOG.property`) ; elle ne lit pas le bien, un identifiant inconnu affiche la même page
(cf. `fiche-bien-catalogue.md`). **Nom et bouton plus petits que la maquette** (23 px et 54 px dessinés), décision du 04/11/2026 : nom en `text-xs` (12 px) sur
mobile et `text-base` (16 px) dès `sm`, bouton de 24 px puis 28 px, à peu près la taille du texte. Le panneau n'a plus sa hauteur fixe de 74 px (elle ne
servait qu'à loger le bouton de 54 px) : il épouse son contenu (38 px sur mobile, 42 px dès `sm`), avec la même marge autour du bouton qu'à gauche du nom. Le nom est un `h4` sous le
`h3` de la catégorie (`heading` de la carte, `h3` par défaut sur `/properties`).

**Parallax des photos, comme les biens d'exception** (04/11/2026). La photo d'une carte est une `ParallaxPhoto` (celle de la Sélection, `catalog/components/`) : son calque,
20 % plus haut que le cadre, avance moins vite que la carte au défilement (de -7,5 % à +7,5 % ; mesuré en défilant : 2,9 %, 5,3 %, puis 7,5 %), sans jamais être
agrandi. Coupé sous `prefers-reduced-motion`, réduit de moitié sur écran tactile. Le zoom au survol, ajouté d'abord à la photo, est retiré : la carte se comporte comme
celles de la Sélection, un seul mouvement par photo.

**Filtres → `/properties`** (décision du 04/11/2026). La barre ne filtre pas la galerie : **« Valider » (ou Entrée dans la recherche) mène à `/properties` avec les
filtres posés en paramètres de l'URL**, au vocabulaire de la liste des biens (`listPropertiesSchema`) : `search` (la recherche, rognée), `typeId` (le type choisi),
`categoryId` (la catégorie choisie, ajoutée le 05/11/2026) et `isAvailable` (`true` ou `false`). Un filtre vide est omis, sans filtre c'est `/properties` tout court (`toPropertiesUrl`, `services/gallery.utils.ts`). La page
`/properties` les relira (nuqs) quand elle sera construite ; pour l'instant elle est vide. La liste « Catégorie » de la première version est devenue **« Type de
bien »**, premier choix **« Tous les types »** ; une liste « Catégorie » est revenue le 05/11/2026, sur les catégories de biens visibles (voir plus bas). Ses choix sont les **types de
biens visibles, lus en base** (`PropertyTypesServicesImpl.visible()`, publique : id et nom des types `isVisible`, dans l'ordre de la position ;
`GET /api/v1/property-types/visible`), préchargés côté serveur par `GallerySection` (le navigateur ne les redemande pas, testé). Sans type visible, ou si leur
lecture échoue, la liste n'a que « Tous les types » et le menu reste (même règle pour « Toutes les catégories »). La liste « Disponibilité » : « Toutes disponibilités » par défaut (la maquette y affiche « Disponible »
alors que la rangée montre aussi des biens réservés et loués), puis « Disponible » et « Indisponible ».

**Filtres regroupés dans un menu « Filtres » + liste « Catégorie »** (décision du 05/11/2026, après la maquette). Les quatre éléments posés côte à côte (recherche, type,
disponibilité, « Valider ») sont **regroupés dans un seul menu** : un bouton « Filtres » (icône, libellé, chevron ; 44 px, rayon 6 ; ouvert, contour et fond or comme celui du
back-office) ouvre un `Popover` aligné à droite, 22 rem au plus et jamais plus large que l'écran. Dedans, dans l'ordre : la recherche d'une adresse, **Type de bien**,
**Catégorie**, **Disponibilité** et « Valider » (pleine largeur). Le `<form role="search">` est **dans** le panneau : il s'ouvre dans un portail, un « Valider » posé hors du
`<form>` ne le soumettrait pas. « Valider » (ou Entrée) referme le menu et mène à `/properties` ; choisir dans une liste ne le referme pas, un premier Échap ne ferme que la
liste (le second, le menu). Le brouillon vit dans la barre : fermer le menu ne perd pas la saisie.
**Catégorie** : « Toutes les catégories » d'abord, puis les **catégories de biens visibles** (`isVisible`, celles que la page « Types et catégories » rend visibles), lues
en base (`PropertyCategoriesServicesImpl.visible()`, publique : id et nom, dans l'ordre du nom ; `GET /api/v1/property-categories/visible`), préchargées côté serveur par
`GallerySection` comme les types. Le choix part dans l'URL sous `categoryId`, le nom du filtre de la liste des biens (`/properties?…&categoryId=…`).

**Composants shadcn, entrée en fondu.** Le menu est fait des briques partagées, qui sont des composants shadcn : `Popover`, `SearchField` (`Input`), `MenuSelect` (`Select` de
Base UI, dont le menu ouvert reçoit `theme-lux` : il vit dans un portail, hors de la page) et `Button`, aux dimensions de la maquette (44 px, rayon 6) via
`className` / `inputClassName` ; `MenuSelect` a vu son icône devenir facultative. Le bouton « Filtres » est un `RevealItem staggered` **en fondu seul** (`from` vide : ni
glissement ni échelle), dans la cascade de l'en-tête, à la suite du titre. Les premières versions filtraient la galerie sur place avec des `<select>` natifs : abandonné.

**Données : réelles depuis le 05/11/2026** (le mock reste en option, voir plus bas). `features/gallery/dto/schema.ts` (la forme de la route : catégories, `availableCount`, biens avec `status` `available | unavailable`),
`mocks/gallery.mock.ts` (trois catégories de quatre biens, 24 / 12 / 18 disponibles, un bien indisponible dans chacune),
`USE_GALLERY_MOCK` **faux par défaut** (`NEXT_PUBLIC_USE_GALLERY_MOCK=true` rend le mock ; les **types et catégories du filtre sont réels** dans les deux cas). Douze photos dans `public/mocks/properties/` (sept
nouvelles, extraites de l'export et recompressées en 1200 px, comme les cinq de la Sélection). **Deux états seulement, décision du 05/11/2026** : disponible ou indisponible (`isAvailable`), sans distinguer « réservé » de « loué » (les badges de la maquette
« Réservé » et « Loué » deviennent « Indisponible »). **Passage au réel (fait le 05/11/2026)** : `GallerySection` précharge la galerie par `GalleryServicesImpl.collections()`
(`services/gallery.server.ts`), le navigateur la lit par `GET /api/v1/gallery` ; le mock ne sert plus que sur demande
(cf. `decisions/galerie.md`).

**Navbar** : le lien « Biens » mène à `/properties` (04/11/2026) ; il est allumé sur cette page et **sous elle** (`/properties/[id]`), l'accueil ne l'étant que sur
`/` (`isActive`, `glass-navbar.tsx`). **À traiter, non fait ici** : les liens « Tout voir » ne portent pas la catégorie. Le lien de la cloche (bien pris) mène à la
fiche faute de parcours dessiné.

## 15. Section Décorateurs — « Les signatures » (04/11/2026)

Frames `hSAsy` (section), `C9Nvb`, `e29ZWu`, note `IJTeJ`, relevées dans l'export de la maquette. Branche `feat/accueil-decorateurs`. Fond `lux-ink` (la Galerie, entre la
Sélection et elle, est en `lux-ink-deep`), padding 104 haut / 110 bas, **pas de marge à droite** : la piste déborde de l'écran. **Un composant unique,
comme la Sélection et la Galerie** : `DecoratorsSection` (`components/decorators/decorators-section.tsx`) précharge les décorateurs côté serveur puis rend
`DecoratorsContent` (client) ; interrupteur `CATALOG_SECTIONS.decorators`, id `decorateurs` (l'ancre du lien « Décorateurs » de la navbar).

**Correction de la maquette** : elle dessine quatre portraits (« Quatre univers, quatre écritures »). La section montre un **carrousel des huit derniers décorateurs
inscrits**, du plus récent au plus ancien ; le texte ne compte donc plus (« Chacun son écriture. Choisissez le décorateur dont le style prolonge le vôtre… »).

**Disposition.** À gauche, l'intro de 360 px : eyebrow « Les signatures », titre sur trois lignes (« Ceux qui », « habillent » en or italique, « nos murs »), texte, bouton
« Voir les décorateurs » et deux flèches de 46 px. À droite, la piste : cartes de 250 px, écart 24, portrait 250 × 340 (rayon 6, liseré or), puis « Prénom Nom »
(Cormorant 22) et le style en italique or (Cormorant 14) **sous** la photo. La marge de gauche est celle du contenu de la page (64 px, centrée au-delà de 1440), la piste
va jusqu'au bord de l'écran, avec la marge de droite du contenu au bout du défilement. Sous `lg`, l'intro passe au-dessus et la piste dessous, toujours à fleur d'écran à droite.

**Ajusté le 20/12/2026** (demande de l'utilisateur, écart avec la maquette) : le bouton et les flèches partagent **une rangée**, le bouton à gauche et les flèches à droite
(`justify-between`). **Sous 380 px** le bouton est retiré : il ne tient pas à côté des flèches, la navbar mène toujours à `/decorators`.

**Carrousel shadcn (Embla)**, pas de Swiper : le `Carousel` enveloppe **toute la rangée**, intro comprise, pour que les flèches de l'intro (hors de la piste) le pilotent par
`useCarousel` ; seule `CarouselContent` est la fenêtre qui défile. `dragFree` (glisser libre à la souris et au doigt), les flèches avancent d'une carte (≈ 274 px),
« précédent » s'éteint au départ et « suivant » à la fin (vérifié, y compris après un glisser). Région nommée « Les derniers décorateurs inscrits ».
`ArrowButton` gagne la taille `md` (46 px) et l'état désactivé (rond éteint, sans bordure or).

**Animations (Motion)** : chaque élément **monte depuis le bas en fondu** et entre l'un après l'autre. L'intro (7 éléments : eyebrow, trois lignes du titre, texte, bouton,
flèches) part de +48 px, les cartes de +56 px, à 0,1 s d'écart, deux cascades (`RevealOnView`) qui partent quand leur colonne atteint les trois quarts de l'écran.
Mesuré : 50 % d'opacité à 197, 296, 397… ms pour l'intro comme pour les cartes. Sous `prefers-reduced-motion`, `MotionConfig` ne garde que le fondu ; sans JavaScript,
`VISIBLE_WITHOUT_JS` les laisse lisibles. Chaque carte est un `RevealItem` **dans** sa diapositive : Embla mesure la diapositive, pas l'élément animé.
**Parallax des portraits** : la `ParallaxPhoto` de la Sélection et de la Galerie, inchangée (de -7,5 % à +7,5 %, jamais agrandie, coupée en mouvement réduit, réduite de moitié
au doigt) ; mesuré : -0,3 %, 2,2 %, 5,2 %, 6,2 % pendant le défilement.

**Photo facultative.** Un décorateur peut ne pas avoir de photo, ou sa photo ne pas charger : ses **initiales** (Cormorant léger or) sont posées derrière le cadre, et
`PropertyPhoto` a une prop `fallback` (`null` pour les portraits) pour que l'image de repli d'**un bien** ne les recouvre jamais. 

**Données : la base, par un service public dédié au catalogue** (04/11/2026). `DecoratorsServicesImpl.latest()` (`features/decorators/`) : **publique** (aucune session ni
permission), elle lit en une requête (`findLatest(8)`) les **8 derniers décorateurs inscrits** non supprimés (`createdAt` décroissant, `id` pour départager), avec le fichier de leur
photo, et les réduit à la projection **`PublicDecorator`** : id, prénom, nom, `decorationType` (le style, vide s'il n'y en a pas) et `photoUrl` (`null` sans photo). **Ni téléphone, ni
email, ni expérience** : `GET /api/v1/decorators`, la liste publique existante, renvoie la fiche entière (`DecoratorSchema`) et mettrait les coordonnées des décorateurs dans le HTML
préchargé de l'accueil. Route **`GET /api/v1/decorators/latest`**, publique, qui rend cette liste (pas une page). `PUBLIC_DECORATORS_MAX` (8) vit dans `dto/schema.ts` : il borne
la lecture et le schéma de la réponse que le navigateur valide (un neuvième décorateur la fait refuser, et des coordonnées envoyées par erreur sont retirées par le schéma).

**Deux chemins, un seul préchargement.** Côté serveur, `DecoratorsSection` précharge par `loadLatestDecorators()` (`services/decorators.server.ts`), qui appelle le service directement : une
URL relative ne se résout pas côté serveur, et ce fichier ne doit jamais être importé par un composant client (le service tirerait la base dans le navigateur). Côté navigateur,
`fetchLatestDecoratorsApi` appelle la route ; comme les décorateurs sont déjà dans le cache hydraté, il ne la redemande pas (testé). **Mock facultatif** :
`NEXT_PUBLIC_USE_SIGNATURES_MOCK=true` (`USE_SIGNATURES_MOCK`, `decorators.api.ts`) remplace les deux chemins par `mocks/signatures.mock.ts`, **huit décorateurs avec portrait** (les
quatre premiers sont ceux de la maquette) : la base de dev n'en a que deux, huit cartes se jugent mieux (les flèches ne défilent qu'avec assez de cartes). Huit portraits dans
`public/mocks/decorators/` : les quatre de la maquette et quatre d'essais antérieurs de la maquette (les « variantes » `generated-…471396` à `…471862` sont les **mêmes** personnes que
celles de la maquette, pas des portraits de plus). Le cas « sans photo » (les initiales) se voit sur les vrais décorateurs : un décorateur sans style n'a simplement pas de ligne de style.

**« Voir les décorateurs » → `/decorators`** (`APP_PAGES.catalogDecorators`), d'abord page vide temporaire, **construite le 06/11/2026** (défilement infini, `GET /api/v1/decorators/catalog`, sans coordonnées : cf. `decisions/decorateurs.md`). **Le lien « Décorateurs » de la navbar mène à `/decorators`** (04/11/2026), comme « Biens » à `/properties` : il n'y a plus aucune ancre dans la navbar, chaque lien mène à sa page et s'allume
sur elle (`isCatalogNavLinkActive`, `catalog/lib/nav-links.ts`). Le `#decorateurs` de la section reste l'ancre de la section sur l'accueil (`scroll-mt`).

## 16. Barre du bas mobile — `CatalogTabBar` (11/11/2026)

**D'où elle vient.** La maquette n'a pas de barre du bas pour le catalogue public, mais **le BO mobile en a une** : la pilule flottante `Tab Bar` (`XIG2I`, dans `Tab Bar Wrap` `HEsTY`
de « BO Comptabilité V4 — Mobile (390) — Marges » ; mêmes pilules en `CaRw7` / `O1TrJs`). On la reprend telle quelle pour le catalogue, sur le thème lux, avec **trois entrées**
(décision du 11/11/2026) : **Accueil, Biens, Décorateurs**.

**Trame relevée** : cadre de 62 px de haut, rayon plein (31), fond `#17130F` à 85 % (`surface-1/85`) avec flou d'arrière-plan 20 (`backdrop-blur-lux-lg`), liseré `#F2ECE11F` (`cream/12`),
ombre `0 8 24 #00000080`, padding 6. Autour, `Tab Bar Wrap` : 16 px sur les côtés, 12 px en bas. Chaque entrée occupe une part égale, en colonne centrée : **icône de 21 px**, **libellé de
10 px** (500), 3 px entre les deux. **Entrée active** : pastille de rayon plein `accent-soft` (`#C9A24B24` = `gold/14`, la même que le lien actif de la navbar), icône `gold`, libellé
`gold-soft` en 600 ; les autres : icône et libellé `muted`. Le BO écrit en Inter ; le catalogue garde sa police de corps, **Jost** (`font-lux-body`).

**Où elle s'affiche** : **sous `lg` seulement** (`lg:hidden`, décidé le 11/11/2026 en même temps que la barre du haut mobile, §17 : c'est dès `lg` que la navbar du haut a ses liens, la barre du bas les porte
tant qu'elle ne les a pas ; elle était d'abord sous `sm`), et **uniquement dans le catalogue
public**, c'est-à-dire par `app/(public)/(catalog)/layout.tsx` — `/`, `/properties`, la fiche d'un bien et `/decorators` —, jamais sur `/connexion` ni dans le BO. Sans elle, une tablette (640 à 1023 px) n'aurait eu aucun lien de navigation.

**Une liste de liens pour les deux barres** : `CATALOG_NAV_LINKS` et `isCatalogNavLinkActive` (`catalog/lib/nav-links.ts`) — libellé, route et **icône de `APP_PAGES`** (`LayoutDashboard`,
`Home`, `Users` ; l'icône d'Accueil est celle de la maquette) —, lus par `GlassNavbar` et `CatalogTabBar`. La règle d'activité est inchangée : « Biens » reste allumé sur la fiche d'un bien,
l'accueil ne l'est que sur lui-même.

**Elle ne cache rien.** Fixe, `z-40` : sous la navbar et sous les fenêtres, listes déroulantes et visionneuse (`z-50` et plus), qui passent devant ; le conteneur laisse passer les clics autour
de la pilule (`pointer-events-none`), et la marge du bas suit `env(safe-area-inset-bottom)`. Le **pied de page réserve sa place** (`TAB_BAR_CLEARANCE`, `pb-20` sous `lg`) pour que « Haut de page »
et les liens légaux ne finissent pas dessous, et le **CTA du Hero** (« Découvrir nos biens ») avait d'abord été remonté de 48 px pour ne pas passer dessous ; **il est revenu à sa place** (`bottom-16`) depuis que la barre est masquée sur le hero (§18).

**Animation (Motion, « tracking »)** — mêmes ressorts que l'`AnimatedSidebar` du BO (`SPRING_LAYOUT` 520 / 42 / 0,8, `SPRING_PRESS` 700 / 35) :
- la **pastille or glisse** d'une entrée à l'autre, et **part au clic**, sans attendre la nouvelle page (`pending` : l'entrée cliquée, valable tant que l'URL n'a pas changé —
  `aria-current` ne suit, lui, que l'URL). Un clic avec Cmd / Ctrl / Maj / Alt ou du bouton du milieu (nouvel onglet) ne la déplace pas ;
- une **pastille crème** (`cream/8`) **suit le pointeur** d'une entrée à l'autre, et le **focus clavier** ; elle ne suit que la souris (`pointerType === "mouse"` : le toucher ne survole
  rien). Elle **apparaît sur place** (fondu, sans glisser depuis l'ancienne entrée), glisse d'une entrée à l'autre, et s'efface **là où elle était** à la sortie de la barre. L'entrée allumée n'en a pas, elle a déjà la pastille or ;
- l'entrée **s'enfonce** sous l'appui (`whileTap`, échelle 0,92).
Sous `prefers-reduced-motion`, `MotionConfig reducedMotion="user"` (`components/providers.tsx`) coupe les déplacements et l'échelle : les pastilles changent de place d'un coup (mesuré : 122 → 236 en
une image, contre une vingtaine d'images avec le ressort).

**Deux pastilles uniques, pas de `layoutId`** (11/11/2026). La première version posait la pastille dans l'entrée allumée avec un `layoutId` (comme la sidebar du BO) : en navigant, elle **restait dans le DOM
mais invisible** — le fondu enchaîné automatique des éléments partagés de Motion s'arrêtait à une opacité de ~0,003 quand une navigation interrompait le rendu (37 étapes sur 60 d'un parcours aléatoire, le
libellé doré sans pastille derrière). Les deux pastilles sont maintenant **hors des entrées**, positionnées par une translation : les entrées ont la même largeur (`flex-1`), une pastille de cette largeur
(`calc((100% - 0.75rem) / 3)`) se place sur l'entrée n par `x: n × 100 %` de sa propre largeur. Aucune mesure ni projection ; le rendu serveur la pose déjà au bon endroit (`initial={false}`, vérifié dans
le HTML) ; sur une page qu'aucune entrée ne porte (`/connexion`, hors du groupe), la pastille or est effacée. **Ce qu'il faut vérifier sur ce genre d'animation : l'opacité et la position finales après
une navigation, pas seulement la présence de l'élément** (0 étape anormale sur 60 depuis).

**Tests** : `catalog/tests/catalog-tab-bar.test.tsx` (entrées et routes, `lg:hidden`, entrée allumée par page, position des pastilles au clic et à l'URL, pastille effacée hors des entrées, clics modifiés, survol souris / toucher / focus).

## 17. Barre du haut mobile — `MobileNavbar` (11/11/2026)

**Pourquoi.** La pilule en verre du bureau (`GlassNavbar` : marge de 48 px, liseré or, rayon plein) n'a pas sa place sur un petit écran : elle débordait. Elle est donc **réservée à
`lg` et plus** (`hidden lg:flex`, ses liens y sont toujours visibles), et **sous `lg` un composant dédié prend le relais**, `MobileNavbar`, avec son propre style (demande du 11/11/2026 ; la limite a d'abord été `sm`,
puis repoussée à `lg` le même jour : tablettes comprises).

**Style** : une **bande sur toute la largeur de l'écran**, collée en haut (`fixed inset-x-0 top-0`) — **ni marge autour, ni liseré, ni coins arrondis**. Verre conservé : `lux-ink` à 65 % avec
flou (`backdrop-blur-lux-lg`), 85 % une fois la page défilée, même ombre (`shadow-lux-nav`) et même transition de 300 ms que la pilule. Hauteur **64 px, 56 une fois défilée** (72 → 56 au bureau).
**Gouttière de 16 px** de chaque côté, celle des sections : le logo n'est pas collé au bord de l'écran. **Logo de 28 px de haut** (36 au bureau), lien vers l'accueil.

**Contenu** : le logo et, tout à droite, le rond à l'icône seule vers le tableau de bord (`APP_PAGES.dashboard`, `aria-label` « Tableau de bord » ; `proxy.ts` renvoie vers la connexion, puis
ici, un visiteur sans session) — il a quitté `GlassNavbar`, qui n'en a plus besoin. Aucun lien de navigation : ils sont dans la barre du bas (§16). Mesuré : 360, 390 et 639 px de large,
bord à 0, rayon à 0, haut de 64 px (56 défilé) ; à 1023 px la barre mobile et la barre du bas, à 1024 px la pilule du bureau avec ses trois liens.

**Le logo** (`CatalogLogo`, `catalog/components/nav/catalog-logo.tsx`) est commun aux deux barres : un lien vers l'accueil, `h-9` par défaut, la hauteur se règle par `className`.

**Tests** : `catalog/tests/mobile-navbar.test.tsx` (logo, rond du tableau de bord, aucun lien de navigation, `lg:hidden`, pleine largeur sans liseré ni arrondi ni marge, logo de 28 px) et
`glass-navbar.test.tsx` (`hidden lg:flex`, plus de rond mobile).

## 18. Barres mobiles masquées sur le hero de l'accueil (11/11/2026)

Sur le hero de l'accueil, plein écran, **`MobileNavbar` (haut) et `CatalogTabBar` (bas) sont masquées** : la photo respire, seule la navbar en verre du bureau (`GlassNavbar`, dès `lg`) reste visible, **elle n'est pas
concernée**. Elles **apparaissent au-delà de 100 px de défilement** (`HERO_REVEAL_SCROLL`, strictement : à 100 px pile elles sont encore masquées) et **se masquent de nouveau en remontant sous ce seuil** — on est revenu sur le hero.

- **Une seule règle, un hook** : `useHiddenOverHero()` (`catalog/hooks/use-hidden-over-hero.ts`) = « on est sur l'accueil (`APP_PAGES.catalog.path`) et la page n'a pas défilé de plus de 100 px » ; il lit `useScrolled(100)`.
  **Seul l'accueil a ce hero** : sur `/properties`, `/decorators` et la fiche d'un bien, les barres sont visibles dès le haut de page (sans elles, ces pages n'auraient aucune navigation à cet endroit). Si une autre page
  reçoit un jour un hero, c'est dans ce hook qu'on l'ajoute.
- **Masquer sans piéger** : la barre du haut remonte hors de l'écran (`-translate-y-full`) et la barre du bas descend (`translate-y-full`), toutes deux en fondu (300 ms, `ease-out`) ; masquées, elles sont **`inert`** — ni clic
  ni focus clavier sur ce qu'on ne voit pas (vérifié : 8 appuis sur Tab depuis le haut du hero n'atteignent aucune des deux). `motion-reduce:transition-none` : sous `prefers-reduced-motion`, la bascule est immédiate.
- **Rendu serveur** : `useScrolled` est faux côté serveur, l'accueil est donc rendu **barres masquées et inertes dans le HTML** (vérifié), sans éclair ; si la page est rechargée déjà défilée, les barres arrivent à l'hydratation.
- **Mesuré** (390 × 800) : défilé de 100 px → haut et bas masqués (opacité 0, `inert`) ; 101 px → haut `y = 0 → 56`, bas `y = 726 → 800`, opacité 1 ; retour à 40 px → masqués ; `/properties` et `/decorators` → visibles à 0 px ;
  1440 px → navbar en verre visible, sans transformation.
- **Le CTA du hero** (« Découvrir nos biens ») revient à `bottom-16` sur tous les écrans : à 101 px de défilement il est déjà à plus de 90 px au-dessus de la barre du bas.

**Tests** : `catalog/tests/use-hidden-over-hero.test.tsx` (seuil, 100 px pile, retour sous le seuil, autres pages, changement de page), `mobile-navbar.test.tsx` et `catalog-tab-bar.test.tsx` (la barre applique l'état : `inert` et
classes), `glass-navbar.test.tsx` (la navbar du bureau n'est jamais masquée) ; `catalog/tests/scroll-to.ts` simule le défilement.
