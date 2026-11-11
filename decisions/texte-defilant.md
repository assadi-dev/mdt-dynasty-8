# Texte qui défile (`OverflowText`)

En place · 11/11/2026 · `components/shared/OverflowText/` (`overflow-text.tsx`, `overflow-text.module.css`, `tests/`),
employé par `app/(public)/catalog/components/property-gallery-card.tsx`.

## Décision

Un titre trop long pour sa place, qui était coupé net par `truncate` (« BB C3 Noir et B… »), **défile de gauche à droite**
pour révéler sa fin, marque une pause, revient, marque une pause. Au repos, il reste tronqué par « … » comme avant. Demandé
le 11/11/2026 pour les noms des cartes de bien du catalogue public ; **un composant partagé**, réutilisable ailleurs.

**Appliqué pour l'instant aux seules cartes de bien publiques** (`PropertyGalleryCard` : la Galerie de l'accueil et
`/properties`, ainsi que les « Biens similaires » de la fiche, qui reprennent la même carte). Pas aux vignettes de la
mosaïque des biens d'exception, ni aux cartes de décorateurs, qui tronquent encore : à brancher quand on le décide.

## Comment

- **Mesure** (`overflow-text.tsx`) : `scrollWidth` du texte moins `clientWidth` du conteneur donne la course ; sous 1 px, le
  texte tient et rien ne bouge. Elle se refait quand la place change (`ResizeObserver`) et quand les polices sont chargées
  (`document.fonts`), la largeur d'un titre en dépend. Côté serveur, rien n'est mesuré : le HTML est le texte tronqué.
- **Mouvement** (`overflow-text.module.css`) : CSS pur, `transform: translateX` seul. Le composant ne pose que
  `data-overflowing`, `--overflow-distance` (la course) et `--overflow-duration`. Un cycle : 15 % de pause, 35 % d'aller,
  15 % de pause, 35 % de retour. La durée garde une **vitesse constante de 36 px/s** (`course / 36 / 0,35`) et **ne descend
  pas sous 4 s** : quelques pixels de course ne donnent pas une pause illisible. Pas de `will-change`, comme le reste du
  mouvement du catalogue.
- **Qui le déclenche** (option A validée) :
  - **écran tactile** (`hover: none`) : en boucle, tant que le texte est à l'écran (`data-visible`, un
    `IntersectionObserver` créé **seulement** pour un texte qui déborde : une page de dizaines de titres n'en crée que pour
    ceux qui bougent) ;
  - **souris** (`hover: hover`) : au survol ou au focus clavier de l'ancêtre marqué **`data-overflow-scope`** (la carte
    entière : on survole la carte, pas les quelques pixels du titre), ou du texte lui-même sans ancêtre marqué. Au repos, le
    « … » reste ;
  - **mouvement réduit** (`prefers-reduced-motion: reduce`) : jamais animé, le « … » reste.
- **Accessibilité** : le texte entier est dans le DOM (lecteurs d'écran, sélection) ; seul l'affichage change. Le nom
  accessible du lien de la carte n'est pas touché.

## Mesuré (11/11/2026, serveur de dev)

Émulation tactile (iPhone 13) : en boucle (`animation-name` posé, `text-overflow: clip`). Souris à 700 px : au repos
`ellipsis`, sans animation ; au survol de la carte, animation et translation de −11 px en milieu de cycle ; à la sortie, retour
au repos. Mouvement réduit : aucune animation, `ellipsis`. Sur les données de dev les noms ne dépassent que de 2 à 11 px : la
course est courte, mais le mécanisme est le même pour un nom de 60 px de trop (durée plus longue, vitesse identique).

## À savoir

- Le composant remplace `truncate` : le parent (le titre) doit pouvoir rétrécir (`min-w-0`, dans une ligne flex). Le texte
  est du `string`, pas du JSX : c'est lui qui est mesuré.
- Les classes de taille et de couleur restent sur le titre (`h3` / `h4`), pas sur le `span` interne ; le test de la Galerie
  (`gallery-section.test.tsx`) lit donc le titre par son rôle.
- Pas de dégradé de bord : le texte est coupé net au bord de sa place pendant qu'il glisse (écarté : un masque
  symétrique estompe aussi les premières lettres au repos). À reprendre si la coupe se voit.

## Tests

`components/shared/OverflowText/tests/overflow-text.test.tsx` : texte dans le DOM, texte qui tient (aucun attribut ni
observateur), tolérance d'un pixel, course et durée à vitesse constante, durée minimale, remesure à l'agrandissement et au
rétrécissement, `data-visible` selon la présence à l'écran, absence de `ResizeObserver`, `className`.
