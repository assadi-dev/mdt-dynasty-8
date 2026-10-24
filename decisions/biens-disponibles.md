# Page « Biens disponibles »

**Statut** : en place (24/10/2026) — tableau et cartes ; seul l'interrupteur « Disponible » agit
**Code** : `app/(private)/(agence)/available-properties/` · `properties/` (composants et hooks réutilisés) · `components/shared/Properties/` · `GET /api/v1/available-properties`

## Décision

- **C'est la gestion de la disponibilité de tous les biens** : la page rend **tous** les biens, quel que soit leur état de disponibilité
  ou de mise en ligne (`isOnline`), avec l'interrupteur « Disponible » pour la changer. Ce n'est pas la liste des seuls biens disponibles :
  basculer un bien en indisponible le laisse dans la liste.
- **La page Biens, sans « En ligne » ni actions.** Même tableau, mêmes cartes (`?vue=cartes`), même recherche et mêmes filtres que
  `/properties` : ce sont **les mêmes composants** (`PropertiesPageClient` avec `scope="available"`), pas une copie. `page.tsx` n'est
  que le point d'entrée.
- **Ce que la portée `available` retire** : la colonne « En ligne » et la colonne d'actions « ⋮ », « Ajouter », les cases à cocher et la
  barre d'actions groupées, la liste « En ligne » du panneau « Filtres », la pastille d'état et le « ⋮ » des cartes, l'atténuation d'un
  bien hors ligne (l'état n'est pas montré). La liste « Disponibilité » du panneau reste (tous / disponible / indisponible), `?isOnline=`
  de l'URL n'a aucun effet.
- **L'interrupteur « Disponible »** (la colonne, le pied de carte, et « Rendre disponible / indisponible » de la page Biens) est proposé
  à qui a l'action **`update-availability` de la ressource `property` ou de la ressource `available-properties`**
  (`canUpdateAvailability`, `properties.abilities.ts`) : l'une ou l'autre suffit, sur les deux pages. Sans aucune des deux, la colonne
  n'existe pas sur la page « Biens disponibles » et l'interrupteur est grisé sur la page Biens.
- **Lecture** : `available-properties:read`, **pas** `property:read`. Route dédiée `GET /api/v1/available-properties`
  (`PropertiesServicesImpl.availableCollections`) : mêmes paramètres que `GET /properties`, **aucun filtre d'état imposé** ; `isAvailable`
  est un filtre facultatif, `isOnline` est ignoré côté serveur.
- **Côté serveur**, changer seulement la disponibilité d'un bien (interrupteur, `PATCH /property/[id]` avec `isAvailable` seul, ou
  `POST /properties/available`) demande `property:update-availability`, `available-properties:update-availability` ou `property:update`
  (qui change tout du bien) ; le refus nomme `property:update-availability`. Toute autre modification (nom, prix, mise en ligne…) demande
  toujours `property:update`.

## Composants réutilisables (`components/shared/Properties/`)

Présentationnels, sans droit ni requête ; la page remplit des emplacements. Importent seulement le type `Property`, les constantes et
`lib/property-format.ts` (`formatPrice`, `toSector`).

| Composant                              | Rôle                                                                                                                |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `PropertyCard`                         | la carte d'un bien ; emplacements `badge` (haut gauche), `menu` (haut droite), `footer` (pied), option `dimOffline` |
| `PropertyCardGrid`                     | la grille et ses états (squelettes, erreur, vide, défilement infini) ; `label` nomme la liste                       |
| `PropertyCover`, `PropertyStatusBadge` | vignette de couverture avec image de secours ; pastille d'état                                                      |
| `PropertiesEmpty`                      | état vide ; `title` et `description` pour une liste restreinte                                                      |

La page Biens remplit les emplacements par `PropertyListCard` (`properties/components/card/`) selon la portée. Pour une troisième liste
de biens (page d'un client, d'une vente…), composer `PropertyCard` de la même façon.

## Grille sur smartphone

Deux colonnes dès le plus petit écran (`grid-cols-2`, puis 3 et 4 colonnes aux grands écrans) ; la carte se compacte sous `sm` : photo de
128 px, marges et textes réduits (nom 12, détail 11, libellés 9 px), loyer et prix de vente l'un sous l'autre, interrupteurs plus petits (26 × 16 px) sur une ligne, **sans leur libellé** (« Disponible », « En ligne » ne s'écrivent qu'à partir de `sm` ; l'interrupteur garde son `aria-label` et sa bulle).

## Points ouverts

- `PropertyListCard`, `PropertiesTableView` et `PropertiesCardView` restent dans `properties/` (ils appellent des hooks de la page) ; les
  pages qui les réutilisent les importent de là, comme les clés de requête (`convention-requetes.md`).
- Le panneau « Filtres » garde « Type », « Catégorie » et « Mode de commercialisation ».
