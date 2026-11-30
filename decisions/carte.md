# Carte de Los Santos (`GtaMap`)

Composant en place, utilisé par l'étape 2 de l'éditeur de bien · 18/10/2026 · `components/shared/Map/`

Repris du POC `gta-v-map-scaffold` (Next 16 + react-leaflet, projet à part). Servira à l'étape 2
de l'éditeur de bien (aperçu 688 × 260 et fenêtre « Coordonnées GPS ») et à la section
Localisation de la fiche du catalogue (`maquette/decisions/bo-ajouter-bien.md`).

## Décision

- **Leaflet 1.9 + react-leaflet 5** (`leaflet`, `react-leaflet`, `@types/leaflet`).
- **Un seul composant**, `GtaMap` (`gta-map.tsx`) :

  ```tsx
  <GtaMap positions={[[x, y]]} interactive={false} className="h-65" label="Emplacement du bien" />
  ```

  | Prop | Rôle |
  |---|---|
  | `positions` | les repères, chacun `[x, y]` **en coordonnées du jeu** ; vide → vue d'ensemble, un seul → centré dessus, plusieurs → cadrés ensemble ; la vue suit les changements |
  | `zoom` | zoom sur un repère seul (défaut 4, de 1 à 6) |
  | `interactive` | `false` fige la carte (ni glisser ni zoomer) : un aperçu dans une page qui défile |
  | `className` | la taille (une hauteur est obligatoire : Leaflet remplit son conteneur) |
  | `onSelect` | un clic sur la carte renvoie `[x, y]` (non arrondi) ; l'appelant déplace le repère |
  | `viewport` | la vue de départ `{ center: [x, y], zoom }`, à la place de celle des repères : une vue enregistrée se réaffiche telle quelle (lue seulement au montage) |
  | `onViewChange` | la vue `{ center, zoom }` remontée au montage, puis après chaque déplacement, zoom ou centrage, y compris quand la carte suit un repère ; centre non arrondi |
  | `controls` | boutons `+`, `−` et « Centrer sur le repère » (grisé sans repère), icônes seules avec infobulle (`GtaMapButton`), en haut ou en bas à droite (`controlsPosition`) ; leurs clics ne placent pas de repère |
  | `wheelZoom` | `"modifier"` : la molette ne zoome qu'avec Ctrl ou ⌘ (seule, elle fait défiler la page) et une étiquette le dit selon l'appareil (Mac, Windows / Linux, tactile), à partir de `md` ; `false` : jamais |
  | `streets` | noms des rues à partir du zoom 3 (par défaut) |
  | `label` | nom accessible |

- **Pas de calibrage à la main** : un CRS Leaflet « plat » dont la transformation affine
  (`GTA_CRS_CONFIG`, `gta-coordinates.ts`) cale les tuiles sur les coordonnées du jeu. Une position
  se pose telle que le jeu la donne (`GetEntityCoords` en FiveM), `[lat, lng] = [y, x]`.
- **Chargé seulement dans le navigateur** : `gta-map.tsx` importe `gta-map-view.tsx` par
  `next/dynamic` (`ssr: false`) ; un squelette tient la place. `gta-coordinates.ts` (conversion,
  calcul de la vue) ne charge pas Leaflet : il reste testable et importable partout.
- **Tuiles « atlas »** uniquement (maquette : « toujours en atlas, pas de satellite »), zooms 0 à 5,
  repère rouge `lux-alert` en SVG (pas d'image à fournir). Fond du conteneur = l'océan des tuiles
  (`#0fa8d2`), `isolate` pour que les calques Leaflet (z-index 1000) restent sous la topbar et les
  fenêtres.

## Roxwood County (30/11/2026)

La carte ajoutée au nord-ouest de Paleto Bay, demandée pour y placer des biens. Les tuiles ne la contiennent pas :
**une image transparente** (`public/maps/roxwood-atlas.webp`, 4749 × 2636, 0,56 Mo) est posée par-dessus
(`ImageOverlay`, `GTA_ROXWOOD`). Notre calage ne change pas : les biens déjà placés ne bougent pas. Les limites de
la carte vont jusqu'à x −6600 et y 10000 ; les tuiles ne sont plus demandées hors de leur cadre (`GTA_TILE_BOUNDS`).

- **Source** : les tuiles communautaires `asarayja/unlimited-mapfiles` (calque `roxwood`, zoom 6), choisies par
  l'utilisateur. **Le dépôt n'a pas de licence** et Roxwood County est une carte payante d'Ambitioneers : à remplacer
  par la minimap fournie avec la carte du serveur si on peut l'obtenir.
- **Fabrication** (hors du dépôt, une fois) : la terre qui diffère de leur calque sans Roxwood, lacs compris, sans
  la mer ; **Paleto Bay reste dessinée par nos tuiles**, sinon ses noms de rues se doublent : l'image ne couvre que
  ce qu'elles montrent comme mer, plus les arrivées des deux ponts (**Bayview Bridge** à l'ouest, **Haines Memorial
  Bridge** au bout de la presqu'île de Lombardt Bay, avec son échangeur et le chemin de terre), tracées à la main.
  Ramenée à la grille de pixels de notre zoom 5, teintes rapprochées des nôtres (moyenne et écart type par canal,
  mesurés sur Paleto Bay). Leur calage diffère un peu du nôtre : un décalage de 6 px à l'est et 25 px au nord (au
  zoom 5, environ 9 et 38 unités du jeu), mesuré sur la côte de Paleto, aligne l'image sur nos tuiles.
- **Pas vérifié en jeu** : relever les coordonnées d'un lieu connu de Roxwood et voir où tombe le repère.
- **Pas d'adresse automatique** : les rues et quartiers de `Foxxite/GTAV-Geo-Json` ne couvrent pas Roxwood. L'adresse
  ne se remplit pas et la fiche n'a pas de légende ; les noms de rues visibles sont dessinés dans l'image.
- **Atlas seulement** : un choix Atlas / Satellite a été essayé le 30/11/2026 puis retiré, faute de vue satellite de
  Roxwood.

## Zoom 6 (30/11/2026)

La carte va jusqu'au **zoom 6** (`GTA_MAX_ZOOM`), un cran de plus pour placer un repère avec précision. Les sources
s'arrêtent au 5 : les tuiles y sont agrandies (`maxNativeZoom`, `GTA_TILE_MAX_ZOOM`) et l'image de Roxwood aussi,
donc **un peu floues**. La limite du zoom enregistré avec un bien suit (`PROPERTY_MAP_ZOOM_MAX = 6`, sans migration :
`mapView` est un `jsonb`) ; un test garde les deux égales.

## Repris du POC / laissé de côté

| Élément du POC | Sort |
|---|---|
| CRS personnalisé + constantes de calage (`gtaCRS.ts`) | **repris** (`gta-coordinates.ts`, `gta-map-view.tsx`) |
| Pin SVG en `divIcon` (`pinIcon.ts`) | **repris**, couleur du thème, plus petit (28 × 38) |
| Chargement client (`next/dynamic`, `ssr: false`) | **repris** |
| Limites de la carte (`maxBounds`) | **reprises**, plus `minZoom` 1 (au zoom 0, la carte fait 256 px) |
| Formulaire d'ajout de pins, popup « Supprimer » | **laissé** : l'état des repères appartient à la page (le formulaire du bien) |
| Calque des noms de rues (`StreetLabelsLayer`, GeoJSON Foxxite) | **repris à la demande** (`gta-street-labels.tsx`) : chargé en direct (270 Ko, une fois par session), sans clic, à partir du zoom 3, dans un calque sous les repères ; dépôt **sans licence** |
| Commandes de zoom Leaflet | **retirées** (style clair hors thème) ; la fenêtre GPS aura ses `+` / `−` de la maquette |

## Vérifié

Dans un vrai navigateur (Playwright), un repère par lieu connu : Maze Bank Tower (-75, -818),
terminal de LSIA (-1037, -2737), ponton de Del Perro (-1850, -1231), aérodrome de Sandy Shores
(1747, 3273), piste de Fort Zancudo (-2047, 3132), Mont Chiliad (501, 5604), Paleto Bay (-448, 6008),
panneau Vinewood (711, 1198) : tous tombent au bon endroit au zoom 5. Le repère de la maquette
(-1265.42, -812.77) tombe à Del Perro, comme son adresse.

**Nom d'un lieu** (`gta-places.ts`, sans Leaflet) : `findGtaAddress([x, y])` renvoie « Rue, Quartier »
(« Prosperity St, Del Perro »), d'après les rues et les **quartiers** (`area.geojson`, 81 zones) de la
même source. Les « rues » de la source sont des zones larges qui se chevauchent (une autoroute couvre
des quartiers entiers) : on prend **le plus petit polygone qui contient le point**, plus juste que le
bord le plus proche (essayé : « Bay City Ave » au lieu de « Prosperity St » à Del Perro). Vérifié sur
des lieux connus : Grove St (Davis), Vinewood Blvd, Paleto Blvd, Power St (Pillbox Hill) ; les quartiers
tombent juste. Chaque fichier n'est demandé qu'une fois par session (partagé avec les noms de rues).

Aussi : une carte qui change de taille dans la page recalcule ses tuiles (`ResizeObserver`), un repère
seul qui bouge sans sortir du cadre ne déplace pas la vue (placer au clic ne recentre pas sous le
pointeur), le fond océan s'arrête à l'intérieur d'une bordure (`bg-clip-padding`).

## Reste à faire

- **Héberger les tuiles** : elles viennent de GitHub Pages (`VIRUXE/gtav-map-tiles`), sans garantie
  de durée. 1 365 tuiles WebP (zooms 0 à 5), légères : à copier dans `public/` ou sur le stockage
  S3, puis changer `GTA_TILE_URL`. Ce sont des rendus communautaires de la carte de Rockstar : usage
  toléré pour un serveur RP, pas une licence libre.
- **Noms des rues et quartiers** : même situation que les tuiles, et sans licence du tout (Foxxite/GTAV-Geo-Json) :
  trouver une source équivalente sous licence claire, ou demander l'accord de l'auteur, avant de les
  servir nous-mêmes. Chaque nom est posé au centre du polygone de sa rue : il tombe parfois à côté de
  la chaussée, et deux noms peuvent se chevaucher.
- **Posée sur un demi-pixel** (une fenêtre centrée par `-50 %`), la carte montre un joint d'un pixel
  entre deux tuiles : la fenêtre GPS arrondit son centrage ; à faire de même pour tout autre conteneur
  centré ainsi.
- La carte du serveur (`maquette/images/map-atlas.png`) et les tuiles atlas sont deux rendus
  différents du même jeu : si le serveur a des lieux propres (MLO), ils n'apparaissent pas.
