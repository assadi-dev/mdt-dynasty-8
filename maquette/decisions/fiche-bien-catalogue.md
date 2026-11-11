# Fiche bien publique (`/properties/[id]`) — plan de construction

Frame `HJoQI` (« Dynasty 8 - Property Detail V4 »), note de spec `UxMBC` (« Spec Fiche Bien V4 »).

## Statut au 06/11/2026 : construite, mise en page NON vérifiée sur la maquette

La page est codée (détail technique : [decisions/fiche-du-bien.md](../../decisions/fiche-du-bien.md)), **sans avoir pu relire
`HJoQI` ni `UxMBC`** (MCP pencil toujours déconnecté) : composition sobre dans le langage lux de l'accueil et du catalogue, à
comparer nœud par nœud. Tous les textes sont dans `CATALOG.property.*` (`constants/catalog.ts`).

**Ce qui est codé** (`app/(public)/(catalog)/properties/[id]/`), dans cet ordre :

1. **En-tête** (`PropertyHeader`) : eyebrow « Fiche détaillée », nom (`h1`, Cormorant 40/56 px), accroche, `StatusBadge`, pastilles
   `AttributePill` du type et de la catégorie (absentes s'ils sont masqués) ; **prix** à droite sur grand écran (`PropertyPrices`,
   « Location » / « Vente », un seul ou les deux selon le mode).
2. **Galerie** (`PropertyPhotoViewer` + `PropertyPhotoRail`) : photo principale 16:10 (4:3 sur mobile) ; rail de 5 vignettes,
   vertical à droite dès `md`, horizontal dessous sur mobile ; « +N » sur la 5ᵉ au-delà de 5 photos (N = total − 4), qui ouvre la
   visionneuse ; une vignette choisit la photo principale ; clic sur la photo principale → visionneuse `react-photo-view`
   (`PhotoSlider`, glissé au doigt, zoom, Échap). Pas de rail pour une seule photo.
3. **Description** (« À propos du bien ») si le bien en a une.
4. **Localisation** (« Le quartier ») si `mapView !== null` : `GtaMap` **interactive et centrée sur le repère** (décision du
   11/11/2026 : on déplace et on zoome ; elle était figée sur la vue enregistrée), légende « Rue, Quartier » tirée du repère
   par `findGtaAddress`.
5. **Biens similaires** — **branchés sur l'API réelle** (11/11/2026, `GET /api/v1/property/[id]/catalog/similar`) :
   `PropertyGalleryCard` en grille 4 / 3 / 2 / 1 colonnes, section **masquée** sans résultat. Critère validé : biens en ligne de
   la même catégorie **ou** du même type (disponibles ou non), jamais le bien lui-même ; la route en rend 5, la fiche en montre 4
   (cf. [decisions/fiche-du-bien.md](../../decisions/fiche-du-bien.md)).
6. **Caractéristiques** (nœud `M8HBlD`) : **supprimée de la fiche** (décision de l'utilisateur) — ni composant, ni texte, ni champ
   de projection pour elle.

**Corrigé le 06/11/2026 d'après les captures de la maquette données par l'utilisateur** (Pencil coupé) ; ce qui suit remplace le
point 1 et la place des prix ci-dessus :

- **En-tête** : lien « Retour au catalogue » (`PropertyBackLink`), nom et badge « Non disponible » / « Disponible » sur la même
  ligne, adresse sous un repère (« Adresse non renseignée » sans adresse). Plus d'eyebrow, d'accroche ni de pastilles.
- **Sous la galerie, deux colonnes** : à gauche `PropertyPrices` (la vente en grand, le loyer dessous), la description et la
  localisation ; à droite **« Résumé du bien »** (`PropertySummary` : disponibilité, prix, taille de stockage ; le bouton
  « Contacter l'agence » de la maquette est retiré, décision de l'utilisateur), qui reste en vue au défilement sur grand écran.
- **Pastilles sous les prix** (`PropertyAttributes`) : « Meublé » et le coffre, chacune seulement si l'information existe (pas de
  « Pas de coffre » ici, contrairement à la capture : décision de l'utilisateur).
- **Vus sur les captures, pas encore faits** : carte « Agence » (nom,
  téléphone, horaires, « Appeler l'agence »), titres de section avec icône à la place des titres en deux tons, « Lire la suite » sur
  la description, « Agrandir la carte » et carte interactive, compteur « 1 / 5 » à gauche de la photo.

Plus : `not-found.tsx` lux (« Bien introuvable », lien « Retour au catalogue »), même page pour un id inconnu ou mal formé, un bien
supprimé, hors ligne ou sans photo (404 `noindex`).

**À vérifier sur `HJoQI` / `UxMBC`** : présence et place des prix (et « prix mensuel » de `r7JYm`) ; taille et ratio de la photo
principale, largeur du rail, place de la visionneuse ; structure de l'en-tête (eyebrow, taille du nom, pastilles, prix) ; ordre
des sections et leurs titres (« À propos du bien », « Le quartier », « Biens similaires », eyebrows inventés) ; présence d'une
légende sous la carte ; nombre de biens similaires (4 montrés, 5 lus : décision du 11/11/2026) ; libellés de la page « introuvable » ; aucun bouton d'action
(contact, rendez-vous, cloche) n'a été ajouté, ni fil d'Ariane — à confirmer qu'aucun n'est dessiné.

---

Le plan d'origine (04/11/2026), conservé pour l'historique :

**Statut : plan partiel le 04/11/2026 — le MCP pencil s'est déconnecté** (`transport not connected to
app: antigravity_ide`, dossier `~/.pencil/socket/` vide) avant d'avoir pu lire `HJoQI` et `UxMBC`.
Essayé : réouverture du fichier (`open -a "Antigravity IDE" pencil-new.pen`) et relance via le binaire
Antigravity (`bin/antigravity-ide -r`) — sans effet, le socket reste vide. Ce qui suit vient des
**règles métier données directement par l'utilisateur** et de ce qui existe déjà dans le code ; la mise
en page exacte (dimensions, en-tête, copie) reste à relever une fois pencil reconnecté (§5).

**Mise à jour du 04/11/2026** : la route `/properties/[id]` existe, en **page vide temporaire** (titre « Fiche du Bien » et un texte), à
`app/(public)/(catalog)/properties/[id]/page.tsx`, déclarée dans `APP_PAGES` (`catalogProperty(id)`). Elle partage le composant `PagePlaceholder` avec
`/properties` et ne lit pas encore le bien. Le bouton rond de chaque carte de la Galerie de l'accueil y mène (cf.
[accueil-catalogue.md](accueil-catalogue.md) §14). Le reste de ce plan est à construire.

## 1. Règles métier confirmées (à appliquer, pas à redessiner)

- **Section Localisation : affichée seulement si le bien a des coordonnées renseignées**
  (`property.mapView !== null` — le champ existe déjà, `jsonb` avec `marker`/`center`/`zoom`,
  cf. `features/properties/dto/schema.ts`). Pas de section vide, pas de carte sans repère.
- **Section « Biens similaires » : affichée seulement s'il existe au moins un résultat** (sinon masquée). Critère **tranché le
  11/11/2026** : les biens en ligne de la **même catégorie ou du même type** (disponibles ou non), jamais le bien lui-même, aucun
  autre critère (ni prix, ni secteur) ; la route en rend 5, la fiche en montre 4.
- Les deux sections dépendent donc d'une **vérification serveur avant rendu** (le service résout les
  données, le composant n'affiche la section que si elles existent) — pas un `if` côté client qui
  masque un bloc vide après coup.

## 2. Visionneuse photo — `react-photo-view`, déjà installé

**`react-photo-view@1.2.7` est déjà dans `package.json` — rien à installer.**

- Un wrapper minimal existe déjà, **mais n'est pas réutilisable tel quel** :
  `components/shared/light-gallery/single/light-viewer-single.tsx`
  (`PhotoProvider`/`PhotoView` autour d'une seule image, pas de galerie, pas de vignettes, nommage et
  structure hors convention — pas de `"use client"`, PascalCase sur un fichier qui devrait être
  kebab-case, export par défaut). À traiter comme une preuve que la lib fonctionne dans le projet, pas
  comme une base à étendre : nouveau composant propre, `PropertyPhotoViewer` (ou nom équivalent). Vu la
  décision d'architecture du 04/11/2026 (cf. `accueil-catalogue.md` §5), il part dans
  `app/(public)/catalog/components/` **si** une fiche décorateur publique le réutilise aussi un jour ;
  sinon il reste local à `app/(public)/properties/[id]/components/`.
- **Comportement demandé** : clic sur l'image principale → ouverture du visualiseur
  (`PhotoProvider`/`PhotoView` de `react-photo-view`) **+ un rail de vignettes vertical, swipable**,
  **5 vignettes visibles**, et si le bien a plus de 5 photos, un **indicateur « +N »** sur la 5ᵉ
  vignette (N = total − 4, c'est-à-dire les photos qui restent au-delà de celles déjà affichées).
  `react-photo-view` ne fournit pas ce rail par défaut : à construire par-dessus (`overlayRender`/
  composition personnalisée de la lib, à vérifier dans sa doc via `ctx7`/`find-docs` au moment de
  coder plutôt que de deviner l'API).
- Donnée : la liste ordonnée des photos du bien (`property-photos`, déjà en place côté serveur — la
  couverture est la première position) ; l'affichage détail réutilisera cette lecture, pas une
  nouvelle.

## 3. Localisation — réutilisation directe de `GtaMap`

Déjà anticipé dans `decisions/carte.md` : *« [GtaMap] servira... à la section Localisation de la fiche
du catalogue »*. Rien à concevoir, juste à brancher :

```tsx
<GtaMap positions={[[mapView.x, mapView.y]]} zoom={mapView.zoom} wheelZoom="modifier" controls
        label="Emplacement du bien sur la carte de Los Santos" className="h-72 …" />
```

- **Décision du 11/11/2026** (la première version était figée, `interactive={false}`, sur `viewport={{ center: mapView.center, … }}`) :
  la carte est **centrée sur le repère** (`positions` + `zoom`, jamais `mapView.center` : la vue que l'agent avait en plaçant le
  repère pouvait le laisser au bord du cadre) et **interactive** — glisser, boutons `+` / `−` / « Centrer sur le repère »,
  pincement sur écran tactile. `wheelZoom="modifier"` : la molette ne zoome qu'avec Ctrl ou ⌘, seule elle fait défiler la page.
- Nom de rue/quartier lisible via `findGtaAddress([x, y])` (`gta-places.ts`, sans dépendance à
  Leaflet) pour une légende sous la carte, si la maquette en montre une — à confirmer à la lecture de
  `UxMBC`.
- Rappel de `carte.md` : tuiles et noms de rues chargés depuis GitHub (pas d'hébergement propre), sans
  licence claire pour les noms de rues — déjà un point ouvert transverse, pas propre à cette page.

## 4. Biens similaires — API (faite le 11/11/2026)

Le prérequis (une lecture publique qui exclut le bien courant et filtre par catégorie ou type) est construit :
`PropertiesServicesImpl.catalogSimilar` et `GET /api/v1/property/[id]/catalog/similar`, cf.
[decisions/fiche-du-bien.md](../../decisions/fiche-du-bien.md).

## 5. À faire une fois pencil reconnecté

Rien sur la mise en page n'a pu être vérifié sur `HJoQI`/`UxMBC` : galerie principale (taille, ratio),
emplacement de la visionneuse déclenchée par clic, structure de l'en-tête (nom, prix, attributs),
ordre des sections (où tombent Localisation et Biens similaires dans le flux), composants déjà
identifiés sur l'accueil/catalogue qui s'appliquent ici (`AttributePill`, `StatusBadge`,
`SectionHeader`), et le reste des notes déjà lues qui mentionnent cette page en creux (`r7JYm` point
15 : champs attendus par bien — surface, niveaux, équipements, décorateur assigné, prix mensuel,
galerie, slug — à confirmer présents sur `HJoQI`).

**Pour débloquer pencil** : ramener l'onglet `pencil-new.pen` au premier plan dans Antigravity IDE
(l'ouverture par chemin et le relancement du binaire n'ont pas suffi cette fois), puis relire `HJoQI`
et `UxMBC` avant de compléter ce fichier.

Frames liées : [[accueil-catalogue]], [[catalogue-biens]], `decisions/carte.md`,
`decisions/photos-des-biens.md`.
