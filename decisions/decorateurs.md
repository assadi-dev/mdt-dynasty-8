# Décorateurs

Schéma, service, routes API · 31/10/2026 ; page du back-office ; page publique `/decorators` · 06/11/2026 ·
`features/decorators/`, `database/drizzle/schemas/decorators.ts`, `app/api/v1/(decorators)/`,
`app/(public)/(catalog)/decorators/`

## Décision

- **Décorateur** = décorateur d'intérieur avec qui l'agence travaille (table `decorators`, migration
  `0021_decorators`). Pas de compte de connexion. Données reprises de la V1 : `firstName` et `lastName`
  (**seuls obligatoires**), `phone`, `email` (adresse du jeu, en minuscules), `experience`, `averageCreationTime`
  (texte libre, « Quelques heures / Jours »), `decorationType` (texte libre), `photoId` (FK `medias`, facultative,
  `set null`), `...timestamps`. Les textes vides sont `null` en base et reviennent `""` (jamais `null`), comme les
  clients.
- **Expérience** : **texte libre** (60 caractères au plus), comme dans la V1 (« Amateur »), vide = non renseignée
  (31/10/2026 ; une liste fermée Débutant / Amateur / Confirmé / Expert avait d'abord été proposée, puis écartée).
  Pas de filtre par expérience : elle se trouve par la recherche.
- **Email** facultatif, vide = pas d'email : la V1 forçait la saisie de « x ». Un email mal formé est refusé.
- **Liste sans compte** : `collections` (`GET /api/v1/decorators`) ne demande **ni session ni permission**, et le
  back-office la lit. Le reste est réservé : `getById` (`decorator:read`), `create`, `update`, `updatePhoto`
  (`decorator:update-photo`), `delete` / `deleteMany` (`decorator:delete`). La liste rend **tous les champs**, téléphone
  et email compris. **Le catalogue public ne la lit pas** (décidé le 06/11/2026, à l'inverse de ce qui était prévu ici :
  aucune page ouverte à tout visiteur n'embarque les coordonnées) : il lit la projection `PublicDecorator`, section
  « Page publique » ci-dessous.
  **Amendé le 11/11/2026** : les coordonnées sont publiques, mais lues **à la demande**, au clic sur une carte (section
  « Fenêtre d'un décorateur » ci-dessous) ; les listes restent sans coordonnées.
- **Liste** : pagination commune (`createCollectionQuerySchema`), tri `lastName` / `firstName` / `createdAt` /
  `updatedAt` (défaut `createdAt` décroissant), recherche dans prénom, nom, téléphone, email, expérience et type de
  décoration ; pas de filtre.
- **Photo** : `photoId` est un média déjà envoyé (route d'envoi des photos) ; il doit exister et être une
  **image** (`BadRequest` sinon). Facultative à la création (la dernière étape du formulaire l'est). Elle se change
  ou se retire par sa propre action, `PATCH /api/v1/decorator/[id]/photo { photoId | null }`
  (`decorator:update-photo`) ; l'ancienne photo est supprimée du stockage au mieux (un échec n'annule pas la mise à
  jour), comme pour les employés. `photoUrl` vaut `/api/v1/media?key=…` (`toMediaUrl`), `null` sans photo. Le fichier est rangé dans
  **`photos/decorators/{timestamp}.{ext}`** (`S3_STORAGE_PREFIXES.decoratorPictures`, envoyé par
  `uploadDecoratorPhotoApi`) ; les biens ont `photos/properties/`.
- **Photo lisible sans compte** : la photo d'un décorateur non supprimé est un média **public**
  (`DecoratorsServicesImpl.isPublicPhoto`, appelé par `isPublicMedia` de `features/medias/services.ts`), sinon la
  page publique n'afficherait pas les portraits.
- **Suppression douce** (`deletedAt`) ; la photo d'un décorateur supprimé redevient privée. Suppression multiple :
  `{ success, fail }`, un id inconnu ou déjà supprimé en `fail` (« Décorateur introuvable. »).

## Routes

| Méthode | Route | Accès |
|---|---|---|
| GET | `/api/v1/decorators?page&pageSize&search&orderBy&orderDirection` | sans compte, lue par le back-office (fiche entière, coordonnées comprises) |
| GET | `/api/v1/decorators/latest` | **public**, projection `PublicDecorator` : le carrousel de l'accueil |
| GET | `/api/v1/decorators/catalog?page&pageSize` | **public**, projection `PublicDecorator` : la page `/decorators` |
| GET | `/api/v1/decorator/[id]/catalog` | **public**, projection `PublicDecoratorDetail` (coordonnées comprises) : la fenêtre d'un décorateur de `/decorators` |
| DELETE | `/api/v1/decorators` `{ ids }` | `decorator:delete` |
| POST | `/api/v1/decorator` | `decorator:create` |
| GET / PATCH / DELETE | `/api/v1/decorator/[id]` | `decorator:read` / `update` / `delete` |
| PATCH | `/api/v1/decorator/[id]/photo` `{ photoId }` | `decorator:update-photo` |
| GET | `/api/v1/decorator/[id]/works` | `decorator:read` |
| PATCH | `/api/v1/decorator/[id]/works` `{ mediaIds }` | `decorator:update-works` |

## Correction liée : médias publics (31/10/2026)

`MediasServices.getFileByKey` **ne contrôlait plus l'accès** : `isPublicMedia` était défini mais jamais appelé,
si bien que **tout fichier** (photos des employés comprises) se lisait sans compte par `/api/v1/media?key=`, à
l'inverse de ce que disent `decisions/medias.md` et les tests (3 tests en échec sur `a9fddcc`). Le contrôle est
rétabli : sans session, une clé inconnue ou un fichier non public lève `UnauthenticatedError` (401), avant toute
lecture du stockage.

## Page du back-office, en trois étapes (31/10/2026)

Demandé dans cet ordre, avec un point de validation après chacune :

1. **Affichage, données fictives** — fait : `app/(private)/dashboard/(entreprise)/decorators/` (tableau `DataTable`,
   panneau de détail `?decorator=<id>`, recherche, tri, colonnes ; « Temps de création » et « Modifié le » masquées
   par défaut). `services/decorators.api.ts` ne lit que `mocks/decorators.mock.ts` (portraits dans
   `public/mocks/decorators/`). `DetailSection` / `DetailField` passent dans `components/shared/DetailPanel/`
   (partagés avec Employés ; copie et texte sur plusieurs lignes facultatifs).
2. **Appels aux routes API et hooks métier** — fait : `services/decorators.api.ts` appelle
   `/api/v1/decorator(s)` (lecture, création, modification, photo, suppression d'un ou de plusieurs ; réponses
   validées par les schémas de la feature ; mock par `NEXT_PUBLIC_USE_DECORATORS_MOCK=true`, qui reprend la même
   forme, écritures comprises). `useDecoratorMutation` regroupe `create`, `update` (champs, sans la photo),
   `updatePhoto`, `remove` et `removeMany` (invalidation et toasts comme Employés ; `create`/`update`/`updatePhoto`
   attendent le formulaire). `getDecoratorAbilities` (`decorator:create|update|update-photo|delete`, serveur
   seulement) est lu par `page.tsx`. **Suppression** : une seule confirmation (`DeleteDecoratorsModal`) pour le
   menu « ⋮ » de la ligne, le pied du panneau (« Supprimer le décorateur », qui ferme ensuite le panneau) et la
   barre de la sélection ; sans `decorator:delete`, ni cases, ni menu, ni pied. La table `decorators` doit exister
   en base : `pnpm db:migrate` (migration `0021`).
3. **Formulaire** — fait : une seule fenêtre en trois étapes pour l'ajout et la modification (`DecoratorFormModal`
   → `DecoratorForm`, `useDecoratorForm`) ; **« Changer la photo »** a sa propre fenêtre (`ChangeDecoratorPhotoModal`).
   - Étapes (pastilles `FormStepper`, passé dans `components/shared/Stepper/` : Employés s'en sert aussi, et
     `useFormSteps`) : 1. nom, prénom, téléphone (préfixe `555-` verrouillé, facultatif), email (facultatif) ;
     2. expérience, temps de création moyen, type de décoration (textes libres) ; 3. photo, facultative. Le schéma est
     celui de la feature : `decoratorFormSchema` (la création sans `photoId`, téléphone sans préfixe).
   - **Ajout** : la photo choisie est recadrée puis **envoyée d'abord**, la fiche est créée avec son `photoId` en une
     requête (un envoi refusé ne crée rien, la fenêtre reste ouverte).
   - **Modification** : le formulaire part de la fiche, toutes les pastilles sont cliquables, le dernier bouton est
     « Enregistrer ». Seuls les champs modifiés partent (`PATCH /decorator/[id]`), puis la photo si elle a changé
     (envoi puis `PATCH /decorator/[id]/photo`, ou `photoId: null` pour la retirer) ; un seul toast (`update` de
     `useDecoratorMutation`). Rien n'a changé : la fenêtre se ferme sans requête. Sans `decorator:update` les champs
     sont en lecture seule, sans `decorator:update-photo` l'étape photo l'est.
   - **Boutons** : « Ajouter un décorateur » (seul bouton or plein), menu « ⋮ » (« Changer la photo », « Modifier »,
     puis « Supprimer » en dernier), pastille « Changer la photo » sur le portrait du panneau. **Pas de pied d'actions**
     dans le panneau : « Modifier la fiche » et « Supprimer le décorateur » en ont été **retirés le 11/11/2026** (à la
     demande, comme pour les Employés) ; modifier et supprimer se font par le menu « ⋮ » de la ligne (mêmes fenêtres, mêmes droits).
   - **Recadrage** : `react-advanced-cropper`, en brique partagée (`usePhotoCropper`, `PhotoCropperField`, aperçu
     en direct), prête pour Employés et « Mon profil » — cf. `recadrage-photo.md`.
   - La fenêtre fait 600 px et défile sur un écran court (`DECORATOR_FORM_MODAL`) : l'étape photo, avec son
     recadrage, est la plus haute. `TextareaField` accepte maintenant une aide (`hint`), comme `InputField`.

## Page publique (`/decorators`, 06/11/2026)

Tous les décorateurs, avec un panneau de recherche et de tri, en défilement infini, sur le modèle de `/properties`
(`catalogue-des-biens.md`).

**Trame à vérifier** : aucune n'a pu être lue (MCP pencil déconnecté, et le projet Open Design ne contient que le
back-office). La page reprend le langage de `/properties` ; mise en page et libellés (`CATALOG.decoratorsPage`) restent à
comparer à la maquette quand pencil reviendra.

- **Données sans coordonnées** : `DecoratorsServicesImpl.catalogCollections(query)`, **sans session ni permission**, rend
  `Paginated<PublicDecorator>` (id, prénom, nom, `decorationType`, `photoUrl`), le schéma étant
  `PublicDecoratorCollectionSchema`. Route `GET /api/v1/decorators/catalog`. `GET /api/v1/decorators` n'a pas changé.
- **DTO** : `listCatalogDecoratorsSchema`, la pagination, la recherche et le tri (section suivante). Un autre paramètre est
  retiré par le schéma.
- **Page** : `page.tsx` lit la recherche et le tri de l'URL (`loadCatalogDecoratorsSearchParams`) et précharge la première
  page de cette requête par le service (`prefetchInfiniteQuery` + `HydrationBoundary`) : les cartes sont dans le HTML, le
  navigateur ne relit rien à l'hydratation, un lien partagé s'ouvre sur ses résultats. Rendue à chaque requête par le
  layout `(public)` (`connection()`).
- **Grille** : 2 colonnes sur smartphone (une seule ferait 490 px de haut par carte), 3 dès `md`, 4 dès `xl` (310 px à
  1440 de large). **Pages de 12**, divisible par 2, 3 et 4 : chaque page remplit des rangées entières, seule la dernière peut
  rester incomplète. Le portrait garde le ratio 250 × 340 à toute largeur (`aspect-250/340`).
- **Doublons** : la pagination se fait par décalage. Un décorateur inscrit entre deux pages ramène le dernier de la page
  d'avant en tête de la suivante : `toCatalogDecorators` ne le garde qu'une fois (sinon deux cartes auraient la même clé).
- **États** : squelettes aux dimensions des cartes au premier chargement et pendant la page suivante, jamais de spinner ;
  erreur sans données (`ListError` + « Réessayer ») ; aucun décorateur (`ListEmpty`, son propre texte, sans bouton) ; aucun
  pour la recherche (« Aucun décorateur ne correspond », avec « Effacer la recherche ») ; échec de la page suivante (les
  cartes restent, « Réessayer » dans le pied de liste) ; pendant le chargement d'une autre recherche ou d'un autre tri, les
  cartes d'avant restent, atténuées (`keepPreviousData`, `isRefetching`), comme `/properties`.
- **Réutilisation** : `app/(public)/catalog/` porte ce que `/properties` et `/decorators` partagent : `CatalogHeader` et
  `CatalogCount` (textes en props, précision du compteur facultative), `CatalogScrollStatus` (textes en props),
  `CatalogEntranceGrid` et `CatalogEntranceItem` (ex-`CatalogPropertyCard` : le `li` qui porte l'entrée), le module CSS du
  mouvement, `lib/catalog-entrance.ts`, `use-entrance-observer`, `use-change-version`, `nextCatalogPage`, et `DecoratorCard` /
  `DecoratorCardSkeleton`.
- **`DecoratorCard`** : largeur et `sizes` réglables, 250 px par défaut (le carrousel de l'accueil garde 250 × 340, le
  portrait passant de `h-85` au ratio). Sous 224 px de large (`@container`), le nom passe à 19 px et revient à la ligne ;
  au-dessus, il reste sur une ligne, coupé si trop long.
- **Mouvement** : section « Mouvement » plus bas.
- **Tests e2e du défilement** : la base de dev n'a que deux décorateurs et le serveur précharge la première page sans passer
  par le navigateur. Le test intercepte donc la route (`page.route`), fait avancer l'heure de la page au-delà du `staleTime`
  (`page.clock`) et signale un retour sur l'onglet : TanStack Query relit la première page par la route interceptée.

## Fenêtre d'un décorateur (page publique, 11/11/2026)

Un clic sur une carte de `/decorators` ouvre une fenêtre (`useModalController`, `DecoratorDetailModal`, largeur `md` =
448 px) avec toutes les informations du décorateur, sur le modèle de la fenêtre d'un membre du Trombinoscope
(`decisions/trombinoscope.md`) : le portrait en grand (photo calée sur le haut, ou initiales), le nom « Prénom Nom » en
Cormorant et le style en italique or (comme la carte), puis les sections du panneau de la page Décorateurs du
back-office (`DetailSection`, `DetailField`) : **Coordonnées** (téléphone, email, copiables) et **Savoir-faire**
(expérience, temps de création moyen ; « Non renseigné » pour un champ vide).

- **Décision de l'utilisateur : les coordonnées sont publiques.** Demandé le 11/11/2026 (« avec téléphone et email »,
  après qu'on lui a rappelé la décision du 06/11 qui les gardait hors du catalogue). N'importe quel visiteur lit donc le
  téléphone, l'email, l'expérience et le temps de création moyen d'un décorateur ; ils restent **absents de la liste**.
- **Lues à la demande, un décorateur à la fois** : `DecoratorsServicesImpl.catalogDetail(id)` (`GET
  /api/v1/decorator/[id]/catalog`), **sans session ni permission**, rend `PublicDecoratorDetail` (`PublicDecorator` +
  `phone`, `email`, `experience`, `averageCreationTime`, textes absents vides, et `works` depuis le 20/12/2026). Les listes (`latest`, `catalogCollections`,
  le HTML préchargé de la page, le carrousel de l'accueil) gardent `PublicDecorator`, sans coordonnées : un robot ou un
  curieux ne les récupère pas d'un coup, il faut ouvrir chaque fiche. **La recherche publique ne cherche toujours pas dans
  les coordonnées** (`findCatalogPage`, inchangé) : essayer des numéros ne dirait pas qui existe.
- **Id** : `catalogDecoratorIdSchema` (`z.guid`, comme la fiche publique d'un bien) ; un id qui n'a pas la forme d'un UUID
  répond « Décorateur introuvable. » (404) **sans lire la base**, comme un id inconnu ou un décorateur supprimé (rien ne les
  distingue).
- **Carte** : `DecoratorCard` reçoit un `onOpen` facultatif. Avec lui (la grille de `/decorators`), un bouton couvre la
  carte (`Afficher la fiche de Rose De Bellombre`, au clavier comme à la souris) et, au survol ou au focus, le liseré et le
  nom passent à l'or. **Sans lui (le carrousel de l'accueil), la carte reste une simple présentation**, non cliquable : la
  fenêtre n'existe que sur `/decorators`.
- **États** : le haut (portrait, nom, style) vient de la liste et s'affiche tout de suite ; le reste charge sous un
  squelette, puis un message et « Réessayer » en cas de panne, ou « Ce décorateur n'est plus présenté. » (404, retiré
  entre-temps, sans « Réessayer »). Croix, Échap et clic à côté ferment ; la fenêtre défile si l'écran est trop court.
- **Pas d'état dans l'URL** (pas de `?decorateur=`) : non demandé ; un lien vers la fiche d'un décorateur n'existe pas.
- **Où** : `app/(public)/(catalog)/decorators/` — `components/modal/decorator-detail-modal.tsx`,
  `hooks/use-decorator-detail-modal.tsx` et `use-fetch-catalog-decorator.ts`, `fetchCatalogDecoratorApi` et
  `CATALOG_DECORATORS.detail` (`services/`), textes dans `CATALOG.decoratorsPage.detail` ; côté serveur
  `features/decorators/` (`PublicDecoratorDetailSchema`, `catalogDecoratorIdSchema`, `catalogDetail`) et
  `app/api/v1/(decorators)/decorator/[id]/catalog/route.ts`.
- **Maquette** : la fenêtre n'est pas dessinée (la trame de `/decorators` n'a pas pu être lue non plus) ; elle suit celle
  du Trombinoscope et les cartes de la page. À comparer à la maquette quand elle existera.

### Recherche et tri (`/decorators`, 06/11/2026)

Panneau dessiné par l'utilisateur (capture : un champ « Rechercher un décorateur… » à loupe à gauche, deux listes et
« Valider » à droite). **Décidé par l'utilisateur** : on garde le champ et **une seule liste, le tri** ; ni la liste « Tous les
styles », ni le bouton « Valider ».

- **Composant** : `DecoratorsSearchPanel` (`components/form/`), sans état : le champ et la liste affichent l'URL. Il pose le
  cadre partagé `CatalogPanel` (`app/(public)/catalog/components/catalog-panel.tsx`, le même que le panneau de
  `/properties` : fond `surface-1`, liseré or à 20 %, rayon 8, `role="search"`, pas de flou) et les classes de champ de
  `filter-field.tsx` (`FILTER_INPUT_CLASS`, `FILTER_SELECT_CLASS`, `FilterField`, sorties de `property-filters-fields.tsx`
  sans changer le rendu de `/properties`). Champ `type="search"` (`SearchField`) et liste `MenuSelect`, chacun nommé
  (`aria-label`) ; pas d'intitulé visible ni d'icône dans la liste, comme la capture. Entrée ne fait rien de plus (la
  soumission est annulée). Pas de bouton d'effacement maison : `SearchField` n'en a pas (seule la croix native du champ de
  recherche apparaît dans les navigateurs WebKit / Chromium). Une colonne sur mobile (le champ, puis la liste, en pleine
  largeur), une rangée dès `sm` (le champ jusqu'à 384 px à gauche, la liste de 224 px à droite).
- **Recherche dans le prénom, le nom et le type de décoration seulement.** La liste du back-office (`findPage`) cherche aussi
  dans le téléphone, l'email et l'expérience : sur une page ouverte à tout visiteur, essayer « 555-90 », puis « 555-907 »…
  dirait si un numéro (ou un email) existe, même sans l'afficher. La lecture publique a donc sa propre méthode,
  `findCatalogPage`, et sa propre configuration (`CATALOG_DECORATORS_COLLECTION`, `repositories/read.ts`). Testé sur le SQL
  produit (`features/decorators/tests/repositories.test.ts`) et en e2e sur la base de dev (le back-office trouve le
  décorateur par son téléphone, son email ou son expérience, la page publique jamais).
- **Debounce de 500 ms** (choix de l'utilisateur) : l'URL suit la frappe (`history: "replace"`), la requête part 500 ms après
  la dernière touche (`useDebouncedValue`, `CATALOG_DECORATORS_SEARCH_DEBOUNCE_MS`). **Une recherche vidée part tout de
  suite** (nouvelle option `flushWhen` de `useDebouncedValue`, sans effet sur ses autres usages) : « Effacer la recherche »
  ou un champ vidé à la main rendent la liste entière sans attendre, et la frappe qui suit repart du délai.
- **Tri** : quatre choix, appliqués tout de suite (`CATALOG_DECORATOR_SORTS`, `Record` de couples `orderBy` /
  `orderDirection`), dans l'ordre du menu : « Plus récents » (inscription décroissante, **par défaut** depuis le
  20/12/2026 ; auparavant le nom de A à Z), « Plus anciens », « Ordre alphabétique », « Ordre alphabétique inversé ». Le nom trie par `lastName`, départagé par
  `firstName` dans le même sens, puis `id` (`paginations` accepte maintenant plusieurs colonnes pour un champ de tri). Le
  DTO n'accepte que `lastName` et `createdAt` (`CATALOG_DECORATOR_SORT_FIELDS`) ; une autre valeur répond 400.
- **URL** : `search`, `orderBy`, `orderDirection`, aux noms du DTO, mêmes parseurs côté serveur (`nuqs/server`,
  `createLoader`) et navigateur (`catalog-decorators.utils.ts`). Les valeurs par défaut ne s'écrivent pas, paramètre par
  paramètre (`clearOnDefault`) : « Plus anciens » donne `?orderDirection=asc`, « Ordre alphabétique inversé »
  `?orderBy=lastName`. Une valeur illisible est ignorée. Chaque requête a sa clé de cache : changer la recherche ou le tri
  repart d'une liste neuve, et la grille se remonte à l'arrivée des nouveaux résultats.
- **Textes** : `CATALOG.decoratorsPage.panel` et `.empty` (`constants/catalog.ts`). Libellés des tris et tri par défaut
  modifiables en un seul endroit.

### Mouvement (`/decorators`, 06/11/2026)

La mécanique CSS de `/properties` (`catalogue-des-biens.md`, « Mouvement » : module `catalog-motion.module.css`, cascade de
`CATALOG_ENTRANCE`, un seul `IntersectionObserver`), avec trois réglages propres à la page :

- **Calendrier** : celui de `/properties` : le panneau entre au rang `CATALOG_ENTRANCE.panel` (0,38 s), les cartes à
  `CATALOG_ENTRANCE.cards` (0,48 s). Avant le panneau, la page sans panneau faisait partir ses cartes à 0,4 s
  (`cardsWithoutPanel`, passé par une prop `cardsAt`) : plus rien ne s'en servant, la constante et la prop ont été retirées ;
  `CatalogEntranceItem` lit `CATALOG_ENTRANCE.cards` directement, `/properties` est inchangée. Le module CSS n'a pas changé.
- **Squelettes de la page suivante** : **un par décorateur attendu** (12, ou ce qui reste), dans la grille des cartes
  (`CatalogDecoratorLoadingRow count`), et posés à l'écart de la grille (`mt-3 md:mt-5`, pour 32 / 40 px comme ses rangées).
  Avant : une seule rangée, 20 px (12 sur mobile) plus haut que la carte qui la remplaçait, puis les autres rangées
  poussaient le pied de liste et le pied de page. Mesuré sur un faux catalogue de 40 (route interceptée) : CLS en
  défilement **1,44 → 0** à 390 px (le pied de page poussé deux fois), 0,0002 → 0 à 1440 ; squelettes et 1ʳᵉ nouvelle carte
  au même pixel (1898 / 1898 à 1440, 2318 / 2318 à 390).
- **Carte** : amplitude et recul **inchangés** (24 px et 0,96 en 0,7 s ; 12 px sans recul en 0,5 s sur tactile ou sous
  640 px). Le portrait fait 310 × 487 à 1440 (une carte de bien 313 × 400) et 171 × 298 sur smartphone : même largeur au
  bureau, la course reste proportionnée, rien à corriger. Parallax et entrée ne se gênent pas : décalage du calque photo
  égal à celui attendu d'après la seule mise en page (écart médian 0,03 px, y compris pendant l'entrée du `li`), aucun bord
  visible sur 264 relevés (course −38 / +38 px au bureau, −10 / +10 sur mobile).

Vérifié aussi : une carte n'entre qu'une fois (aucune animation relancée à l'arrivée d'une page ni au retour en haut), lots
bornés à 0,24 s et repartant de zéro, aucune frame longue pendant le défilement. **Mouvement réduit** : fondu de 0,2 s sans
délai, calque du parallax à 0 px. **Sans JavaScript** : cartes `data-enter="page"` opaques, aucun `opacity: 0` ni état
`wait` dans le HTML. **Clavier** : la carte n'a aucun élément focusable (pas de fiche publique), `:focus-within` ne sert
donc à rien ici ; une carte en attente reste dans l'arbre d'accessibilité et entre dès qu'un lecteur d'écran ou la
recherche de la page la fait défiler à l'écran.

Restant, hors mouvement : la 1ʳᵉ photo, au-dessus de la ligne de flottaison, est l'élément LCP et charge en différé
(avertissement de Next en dev, aussi sur `/properties`).

## Réalisations (20/12/2026)

Les images des chantiers d'un décorateur. Plan et lots : `docs/plan-realisations-decorateurs.md`. Les six lots sont
faits : **A** (table et métier), **B** (effacement à la suppression), **C** (routes), **D** (colonne et fiche), **E**
(gestion à l'écran) et **F** (clôture).

- **Table `decorator_works`** (migration `0039`) : liaison ordonnée vers `medias`, `media_id` unique, **sans
  `deletedAt`** : retirer une réalisation l'efface du stockage, sans restauration (demandé ainsi).
- **Dans `features/decorators/`**, pas dans une feature à part : même ressource de droits, même journal, et la
  suppression d'un décorateur en aura besoin sans cycle d'imports.
- **Une seule écriture, la liste entière** : `replaceWorks(id, { mediaIds })` (`decorator:update-works`) ajoute,
  retire et réordonne. 30 images au plus, 2 Mo chacune (800 Ko jusqu'au 20/12/2026). Lecture : `listWorks` (`decorator:read`), adresses qui
  exigent une session. **Les images, elles, sont publiques** depuis le 20/12/2026 (section « Réalisations au
  catalogue » ci-dessous).
- **Un fichier ne devient réalisation que s'il a été envoyé dans `photos/decorators/works/`** : retirer détruit le
  fichier, on ne doit pas pouvoir y rattacher le document d'un client. Tout est vérifié avant le premier effacement.
- **Effacement : le fichier, puis la liaison, puis la ligne `medias`** (douce). Si le stockage garde un fichier, sa
  ligne reste, rien n'est ajouté ni réordonné, et l'appel lève `BadGateway` : il se rejoue.
- **`worksCount`** dans `Decorator` (sous-requête ; donc public comme `collections`), absent des projections publiques de la liste.
- **Journal** : `decorator.updated`, champ « Réalisations » (ajoutées, retirées). Un réordonnancement n'écrit rien.
- **Suppression d'un décorateur** (`delete`, `deleteMany`) : ses fichiers sont effacés **d'abord**. S'il en reste un
  (stockage en panne), le décorateur **n'est pas supprimé** (`BadGateway`, ou `fail` avec sa raison) : on rejoue. Sans
  cela, des fichiers resteraient sans personne pour les retirer. Ce qui est déjà détruit est tracé ; la ligne
  `decorator.deleted` garde le nom des images. La photo de profil, elle, reste (seules les réalisations étaient
  demandées).

### L'écran (lot D)

- **Colonne** pour qui a `decorator:read` ; la fenêtre lit `listWorks` à l'ouverture. L'affiche prend la première
  image reçue ; sans réalisation, la couleur dominante de sa photo.
- **Couleur dominante** (demandée le 20/12/2026, à la place du portrait flouté) : `fast-average-color`, lue dans le
  navigateur (`hooks/use-dominant-color.ts`). **Les presque blancs et les presque noirs sont écartés** : sinon un ciel ou
  une ombre l'emportent et le haut reste gris. Fondue dans la carte par son propre masque (`mask-fade-poster`,
  une courbe en S) : le voile à trois arrêts de l'affiche y laissait une ligne visible sur fond clair. Sans photo ou photo illisible : le fond de carte. La photo doit venir de la même
  origine (`/api/v1/media`), sans quoi le canevas est interdit de lecture.
- **La fiche suit le thème** : voile `bg-scrim-poster` (`app/globals.css`), construit sur `var(--card)`.
- **Visionneuse ouverte depuis une fenêtre : `useViewerOverModal`** (`hooks/`), partagé avec les documents d'un
  client. Elle se pose hors de la fenêtre, qui garde le focus : sans ce hook, Échap fermerait aussi la fiche, un clic
  sur le fond de la visionneuse aussi, et **les flèches ne lui parviendraient pas** (la fenêtre de Base UI les arrête ;
  le hook les réémet sur `window`). Trouvé en recette navigateur, invisible en test tant qu'on simule la visionneuse.

### La gestion à l'écran (lot E)

- **Même fenêtre que la fiche** (`decoratorWorksWindow`) : passer d'une vue à l'autre la rouvre, React garde le
  composant. Réservée à `decorator:update-works`.
- **Rien ne part avant « Enregistrer »**. Les nouvelles images partent par lots de 2, successifs, puis la liste entière
  est écrite. Après un échec, ce qui est déjà envoyé n'est pas renvoyé. **Limite** : si on abandonne après un échec, les
  fichiers déjà envoyés restent dans le stockage sans décorateur (comme pour la photo d'un décorateur).
- **La liste est relue avant d'être modifiable** : l'enregistrement la remplace, une liste en cache effacerait pour de
  bon les images ajoutées par quelqu'un d'autre. Deux personnes qui modifient en même temps : la dernière l'emporte.
- **La vue de gestion est centrée sans translation** : avec `translate -50 %`, Swapy envoyait la vignette tirée hors de
  l'écran. Valable pour tout `PhotoUploader` posé dans une fenêtre. Trouvé en recette, invisible dans jsdom.
- La fenêtre a une **hauteur fixe** (760 px, moins sur un petit écran), la même pour la fiche et la gestion, avec ou
  sans image (20/12/2026).
- La confirmation de suppression annonce le nombre d'images effacées définitivement.
- **« Ajouter des réalisations » est aussi dans le menu « ⋮ »** d'une ligne, en première position : il ouvre la fenêtre
  directement sur l'ajout (`decorator:update-works`, demandé le 20/12/2026).

### La 4ᵉ étape du formulaire (20/12/2026)

Demandée par l'utilisateur : les réalisations se posent aussi depuis l'ajout et la modification, et le formulaire est un
peu plus haut.

- **Étape « Réalisations »**, facultative, avec `decorator:update-works` (sinon trois étapes). Même dépôt que « Gérer les
  images » (`DecoratorWorksUploader`), vignettes plus petites.
- **Rien ne part avant le dernier bouton.** Les images partent d'abord : si une est refusée, rien n'est créé ni modifié.
  À l'ajout, la liste se pose sur la fiche créée ; si elle seule échoue, le décorateur existe déjà (recommencer le
  créerait deux fois) : la fenêtre se ferme avec un avertissement, les images se rajoutent depuis sa ligne.
- **En modification**, la liste est relue à l'ouverture et n'est envoyée que si elle a changé.
- **La photo n'est plus la dernière étape** : la recadreuse disparaît avec son étape, la photo est donc recadrée en la
  quittant et le cadrage revient au retour (`keep` / `restore` de `usePhotoCropper`).
- **Fenêtre à hauteur fixe** (640 px, moins sur un petit écran), la même à chaque étape, centrée sans translation
  (Swapy). « Changer la photo » garde ses réglages (`DECORATOR_PHOTO_MODAL`).

### Recette et mise en ligne (lot F, 20/12/2026)

Recette dans Chrome sur la base et le stockage locaux, avec 30 images : envoi, refus (format, 2 Mo, 31ᵉ image),
visionneuse et fermetures, abandon sans envoi, enregistrement en échec puis reprise, trois thèmes à 390, 600, 834 et
1440 px, refus sans session (401), catalogue public sans réalisation, suppression de deux décorateurs sans fichier
restant.

**Non éprouvé dans le navigateur** : un compte sans `decorator:update-works` (couvert par les tests) et le
réordonnancement au doigt sur un vrai téléphone (souris et clavier seulement).

**À la mise en ligne** :

1. `pnpm db:migrate` (migration `0039`, table `decorator_works`).
2. Vérifier les droits dans la page Rôles. Un rôle qui a `decorator:*` (le Patron par défaut) a
   `decorator:update-works` d'office. `pnpm db:seed` ne l'ajoute pas à un rôle qui a déjà un droit sur les
   décorateurs : il se coche à la main.

### Réalisations au catalogue (20/12/2026)

Demandé par l'utilisateur : « Voir les réalisations » dans la fenêtre d'un décorateur de `/decorators`, **grisé** quand il
n'en a pas, sans « Gérer les images ».

- **Les images deviennent publiques** : `catalogDetail` rend `works` (`{ id, url }`, dans l'ordre, jamais le nom du fichier)
  et `/api/v1/media` les sert sans compte (`isPublicWork`, à côté de `isPublicPhoto`). Retirer une image ou supprimer le
  décorateur l'efface, donc la retire aussi du catalogue. Les listes publiques n'en portent rien.
- **Même fiche qu'au back-office, en lecture seule** : l'affiche, la mosaïque et la fiche sont passées dans
  `components/shared/DecoratorWorks/` (`useDominantColor` dans `hooks/`). Sans `onManage`, aucun bouton d'ajout ni de
  gestion ; `back` ajoute la flèche « Revenir à la fiche ». Côté catalogue : `components/modal/decorator-works-modal.tsx`.
- Un clic à côté ne ferme pas la fenêtre des réalisations (la croix et Échap, si).

## À faire

- Brancher le recadrage sur la page Employés et « Mon profil » (`recadrage-photo.md`).
- Comparer `/decorators` à sa trame quand le MCP pencil reviendra.
- `pnpm db:migrate` pour créer les tables (`decorators`, `decorator_works`).
