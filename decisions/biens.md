# Biens : éditeur de bien en quatre étapes

Page « Biens » (un lien) en place ; éditeur : **socle des étapes, étapes 1 « Le bien », 2 « Adresse et localisation » et 3 « Commercialisation » en place, étape 4 à venir**, sur **données simulées** · 18/10/2026 · `app/(private)/(gestions)/(agence)/properties/`, `features/properties/dto/schema.ts`

## Décision

- **Deux pages** : `/properties` (liste) et l'éditeur, `/properties/editor` pour **créer** et
  `/properties/editor/[id]` pour **modifier** (même structure, le titre dit « Modifier un bien
  immobilier »). Registre `APP_PAGES` : `properties`, `propertiesEditor`, `propertyEditor(id)`.
- **La liste est dessinée depuis le 23/10/2026** (tableau par défaut, vue cartes en défilement infini,
  colonne Adresse masquée par défaut, interrupteurs « Disponible » / « En ligne » avec infobulle) : relevé
  dans `maquette/decisions/bo-biens.md`, **pas encore codée**. En attendant, `/properties` ne porte que le bouton
  « Ajouter un bien », sous un état vide. C'est un **lien** (`Link` + `buttonVariants`), pas un
  `<Button render={<Link />}>` : la doc shadcn le déconseille pour Base UI, dont le `Button` pose
  `role="button"` et masque le rôle « lien » de l'ancre.
- **L'éditeur suit la maquette « BO Ajouter un bien V4 »** : un formulaire en **quatre étapes** (Le
  bien · Adresse et localisation · Commercialisation · Photos), relevé dans
  `maquette/decisions/bo-ajouter-bien.md`. Une première version, écrite sans pouvoir lire la maquette,
  était un formulaire d'une page aux champs inventés (prix unique, catégorie, « publié ») : elle a été
  remplacée.
- **Socle des étapes (fait)** : `PropertyForm` porte un seul formulaire React Hook Form pour les quatre
  étapes, avec le stepper, la carte de l'étape courante, l'aperçu de la fiche avec « Avant
  publication » et la barre d'action. Règles :
  - « Continuer » **valide les champs de l'étape courante** avant d'avancer (`form.trigger`, champs de
    `PROPERTY_STEPS`) ; s'il refuse, le rappel de la barre d'action passe en corail et se secoue.
  - On revient en arrière librement (« Précédent », pastilles), sans valider ; les pastilles ne mènent
    qu'aux étapes **déjà atteintes**. Une modification part d'un bien complet : toutes les étapes sont
    atteintes.
  - L'enregistrement final valide tout ; s'il refuse, il ramène à la **première étape en erreur**.
  - « Avant publication » se coche **en direct** : une étape est faite quand aucun de ses champs n'est
    en erreur au regard du schéma complet (`usePropertyCompletion`).
  - Entrée dans un champ avant la dernière étape = « Continuer », jamais un envoi.
  - La carte de l'étape reçoit le focus à chaque changement (annonce « Étape 2 sur 4 — … »).
- **Animations (Motion)** : `StepTransition` (`components/shared/Motion/`) glisse l'étape qui entre du
  côté du déplacement (avant : par la droite, retour : par la gauche) pendant que l'ancienne sort, et
  anime la **hauteur** de la carte d'une étape à l'autre ; les pastilles changent de couleur et de
  contenu (numéro → coche) ; la checklist, les pastilles « Meublé » / « Disponible » et la couverture
  entrent par un fondu ; le libellé du bouton principal change par un fondu. Sous
  `prefers-reduced-motion`, il ne reste que les fondus (`MotionConfig`).
- **Champs : étape par étape.** **Étape 1 « Le bien » faite** (nom, type de propriété, accroche et son
  compteur, meublé, coffre de stockage et sa capacité, description rédigée dans une fenêtre). **Les étapes 2 et 3 sont faites** (voir
  leurs sections plus bas). L'étape 4 montre encore un contenu provisoire (`PropertyStepPlaceholder`) :
  en création on peut parcourir les étapes, mais **l'enregistrement final échouera** tant que les
  photos n'ont pas leur champ.
- **Validation** : le formulaire est en `mode: "onChange"`. Avec `onTouched`, l'erreur laissée par un
  « Continuer » refusé restait affichée jusqu'à ce qu'on quitte le champ, même corrigé. « Continuer »
  fait apparaître d'un coup les erreurs de l'étape, y compris celles qui lient plusieurs champs
  (capacité du coffre manquante) à côté des champs vides.
- **`ComboboxField`** (`components/shared/Inputs/`) : shadcn `Combobox` (Base UI) branché sur React
  Hook Form, même contrat que `SelectField` (libellé, astérisque, erreur animée), avec `clearable` et
  `emptyText`. Le champ a un `aria-label` en plus du `<label>` : ouverte, la liste passe le reste de la
  page, `<label>` compris, en `aria-hidden`, et le champ perdait son nom. `SelectField` reste dispo
  (listes courtes sans recherche), il n'est plus utilisé par l'éditeur.
- **Briques partagées ajoutées pour l'étape 1** (`components/shared/Inputs/`) : `FieldLabel`
  (astérisque or, complément à droite), `ChoiceCardsField` (cartes-choix à rond de sélection),
  `NumberInput` (Base UI `NumberField` : valeur `number | null`, préfixe / suffixe, flèches en
  option), `BO_*` dans `bo-field.ts` (champs de 40 px sur `lux-ink`) ; `InputField` gagne `required`,
  `hint` et `labelAddon`, `SelectField` gagne `required`, `SwitchField` et l'interrupteur shadcn une
  taille `lg` (44 × 26, celle de la maquette).
- **Type de propriété (facultatif) et catégorie (obligatoire) : deux combobox** (décision du 18/10/2026 ; **catégorie
  rendue facultative le 20/10/2026, puis obligatoire et type rendu facultatif le 05/11/2026** — voir plus bas, « Type et
  adresse facultatifs, catégorie obligatoire »). Ce qui suit, jusqu'à ce passage, décrit l'état du 20/10/2026. La **catégorie** (`property_categories`) est un champ
  **ajouté à la demande, absent de la maquette** ; un bien peut n'en avoir aucune : sans astérisque, sans
  erreur, et une croix efface le choix. Vide, elle est `""` dans le formulaire et **`null` en base**
  (`properties.category_id` accepte `NULL`, migration `0010_properties_category_optional`) ; le type, lui,
  reste obligatoire et sans croix. Ce
  sont des `ComboboxField` : on tape pour filtrer la liste (sans tenir compte de la casse ni des
  accents), « Aucun résultat » si rien ne correspond. La liste « Avant publication » (« Nom, type et
  accroche ») n'attend donc pas la catégorie. Elle est posée sur la ligne du dessous, sous le nom, dans la même grille à deux
  colonnes (la maquette n'a que Nom / Type sur cette ligne).
- **Modèle de données** (`features/properties/dto/schema.ts`, relevé de la spec de la maquette) : nom,
  type de propriété (`property_types`, **facultatif** depuis le 05/11/2026), catégorie (`property_categories`, **obligatoire** depuis le 05/11/2026), accroche (50 caractères
  au plus), meublé, coffre (`none | onRequest | chest` + capacité en kg), description, adresse,
  repère, centre et zoom de la carte dans un seul objet `mapView` (`{ x, y, center, zoom }`, facultatif :
  `null` sans repère), mode de commercialisation
  (`rental | sale | both`) et **prix de location et de vente (toujours des nombres : 0 pour le prix que
  le mode ne concerne pas)**, mise en ligne (`isOnline`), disponible (`isAvailable`), photos (au moins
  une à la création ; feature `property-photos`) dont la première est la couverture. Règles inter-champs : capacité exigée avec un coffre, prix exigé (et
  supérieur à 0) selon le mode ; ce qui n'a plus de sens (capacité sans coffre, prix hors du mode) est
  remis à **0**, comme la base l'enregistre. **Noms alignés sur la base le 19/10/2026** : `tagline`
  (accroche), `chestType` / `chestCapacity` (coffre), `salePrice` (prix de vente) ; le mode reste
  `rental | sale | both`.
- **Données simulées, pour les tests seulement** (`mocks/properties.mock.ts`, `mocks/property-options.mock.ts`) :
  la table, la feature `properties/`, la feature `property-photos/` et les routes `/api/v1/property…`
  **existent depuis le 19/10/2026** (voir `table-properties.md`, `photos-des-biens.md`). Le formulaire appelle
  **toujours l'API réelle** (développement comme production) : les photos partent d'abord, au clic sur
  « Publier le bien » (`photos-formulaire.md`), puis le bien se crée. Les mocks ne servent plus que sous Vitest
  (`process.env.NODE_ENV === "test"`, dans `USE_PROPERTIES_MOCK` et `USE_PROPERTY_OPTIONS_MOCK`) ; les variables
  `NEXT_PUBLIC_USE_PROPERTIES_MOCK` et `NEXT_PUBLIC_USE_PROPERTY_OPTIONS_MOCK` n'existent plus (21/10/2026).
  Un test peut quand même remplacer l'un des deux drapeaux par `vi.mock` pour exercer la voie réseau (les tests
  de `properties-upload-api`, `use-property-options-real`). Le mock imite le service : mêmes schémas de
  validation, photos avec rang (la première est la couverture), la modification pose la liste de photos envoyée
  (comme l'API) et laisse les photos telles quelles quand elle est absente. Les listes « Type de propriété » et
  « Catégorie » viennent des **vraies données de la base** (`GET /api/v1/property-types` et
  `property-categories`, session et droits `property-type:read` / `property-category:read` requis) ; la
  catégorie est grisée quand sa liste est vide.
- **RBAC** : ressource `property` (`read | create | update | delete`) ajoutée au catalogue,
  **proposition non validée**. Sans `property:create` (ou `property:update`), l'éditeur renvoie vers
  la liste ; « Supprimer » (en modification, hors maquette) est masqué sans `property:delete`.
- **Champs partagés** `SelectField`, `TextareaField`, `SwitchField` ajoutés à
  `components/shared/Inputs/` (habillages `LUX_SELECT`, `LUX_TEXTAREA`, `LUX_SWITCH`).

## Étape 2 — Adresse et localisation (18/10/2026)

- **Maquette modifiée d'abord, à la demande** (`v1Nxv`, `orKZW`) : l'adresse (`Adresse *`, icône
  `map-pin`) prend toute la largeur ; dessous, deux champs **Coordonnée X / Coordonnée Y** (ceux de la
  fenêtre GPS, 40 px, lettre de l'axe et flèches) remplacent le champ en lecture seule « X … · Y … ».
  Les coordonnées se saisissent donc aussi à la main ; rappel de la barre d'action : « Saisissez les
  coordonnées, ou placez le repère depuis la carte. »
- **Type des coordonnées : nombre décimal, jamais arrondi** (décision du 19/10/2026 : « exactement ce que
  renvoie la carte » ; elles étaient gardées à deux décimales par `roundCoordinate`, supprimé). Pas de
  texte : une coordonnée ne se compare, ne se trie ni ne se borne comme du texte. Elles s'affichent et se
  saisissent **comme le jeu les donne**, point décimal sans séparateur de milliers (« -1265.42 »,
  `locale` `en-US` du champ) ; une virgule tapée ou collée au clavier français devient un point
  (`acceptDecimalComma` de `NumberInput`), sinon la décimale se perdait. **L'affichage s'arrête à trois
  décimales** (le défaut d'`Intl`), la valeur gardée reste entière. Le champ ne reçoit **aucune option
  d'arrondi** (`maximumFractionDigits`…) : Base UI arrondirait alors la valeur du formulaire dès que le
  champ perd le focus, même sans y toucher (`COORDINATE_FORMAT`, `properties.utils.ts`).
- **Facultatives, mais ensemble** : l'erreur « Renseignez les deux coordonnées. » s'affiche sous celle
  qui manque, et chaque champ revalide l'autre (`deps` de `NumberField`) : vider la seconde efface
  l'erreur.
- **Aperçu de carte** (`GtaMap`, `decisions/carte.md`) : figé, le repère suit la saisie ; « Ouvrir la
  carte » ouvre la **fenêtre « Coordonnées GPS »** (`PropertyLocationModal`, 680 px, maquette `tYGBN`) :
  un clic pose le repère, zoom `+` / `−`, X et Y à la main, « Valider la position » (exige les deux) ou
  « Annuler ». Brouillon, comme la description. Le formulaire de la fenêtre est en `noValidate` : le
  champ de Base UI rend un `<input type="number" step="1">` caché, et le navigateur refusait « 140.87 ».
- **Carte du bien : tout dans `mapView`** (demande du 18/10/2026, format changé le 19/10/2026) : le repère
  du bien, le centre et le zoom de l'aperçu, **dans un seul objet** `{ x, y, center: [x, y], zoom }`, pour
  que **le catalogue affiche la carte telle que l'agent l'a réglée**. `x`, `y` = le repère ; `center` = le
  centre de la vue (le tuple que renvoie `onViewChange`, qui peut être loin du repère : on peut cadrer une
  rue entière autour d'un bien) ; `zoom` = entier de 1 à 6 (`PROPERTY_MAP_ZOOM_MIN` / `MAX` ; 5 jusqu'au 30/11/2026).
  **Plus de champs `x` ni `y` à part** dans le schéma, le formulaire et le mock : les champs
  « Coordonnée X / Y » se lient à `mapView.x` et `mapView.y`, et chaque valeur s'écrit sur son propre
  chemin (`mapView.x`, `.y`, `.center`, `.zoom`) pour qu'un clic qui pose le repère et la carte qui se
  recentre ensuite ne s'écrasent pas. **Aucune valeur n'est arrondie.**
  Le centre et le zoom s'enregistrent **dès qu'il y a un repère** : le centrage de départ (sur le repère,
  zoom 4, même si l'agent n'a pas touché la carte), puis chaque déplacement, zoom ou « Centrer sur le
  repère ». Sans repère, la sortie du schéma est `null` ; si la carte n'a rien renvoyé, la vue est celle de
  départ (centrée sur le repère, zoom `PROPERTY_MAP_DEFAULT_ZOOM` = 4). Pendant la saisie, le schéma
  accepte l'état intermédiaire (un seul des deux champs rempli : « Renseignez les deux coordonnées. » sous
  celui qui manque) ; la sortie est toujours un objet complet ou `null`, et rejouer la sortie en entrée
  donne la même sortie (le front envoie ce que le schéma a validé).
  **En base** (`table-properties.md`) : **une seule colonne `jsonb` nommée `mapView`**, ce même objet ;
  elle remplace les colonnes `x`, `y` et les trois colonnes `map_center_x`, `map_center_y`, `map_zoom`
  prévues d'abord. Côté catalogue : `<GtaMap positions={[[mapView.x, mapView.y]]}
  viewport={{ center: mapView.center, zoom: mapView.zoom }} interactive={false} />`. Le cadre visible
  dépend de la taille de la carte : à centre et zoom égaux, une carte plus large montre plus de terrain
  autour.
- **Aperçu de carte interactif** (demande du 18/10/2026, maquette mise à jour d'abord) : un clic y
  pose le repère (X et Y tels que la carte les donne), on la fait glisser, on zoome par `+` / `−` (ou en pinçant) et
  « Centrer sur le repère » (grisé sans repère) la ramène au bien. **La molette seule fait défiler la
  page ; avec Ctrl ou ⌘, elle zoome** (`wheelZoom="modifier"`, comme une carte Google intégrée) : la
  carte occupe presque toute la hauteur de l'écran. Une étiquette le dit en bas à gauche, selon
  l'appareil : « Ctrl + molette pour zoomer » (Windows, Linux), « ⌘ + molette pour zoomer » (Mac ; le
  pincement du trackpad zoome aussi), « Pincez pour zoomer » (tablette tactile, iPad compris) ;
  masquée sur smartphone.
  « Ouvrir la carte » et les boutons de carte sont des **icônes seules avec infobulle** (`GtaMapButton`).
- **Adresse proposée d'après la position** (demandes du 18/10/2026) : « Rue, Quartier »
  (« Prosperity St, Del Perro », `findGtaAddress`, `decisions/carte.md`). **Un point choisi sur la
  carte** (clic sur l'aperçu, « Valider la position » dans la fenêtre) **remplace l'adresse**, même
  tapée à la main : choisir sur la carte, c'est désigner le lieu. **Des coordonnées tapées à la main**
  ne la remplissent que si le champ est vide ou contient encore la dernière adresse proposée (ajuster
  X ou Y n'efface pas une adresse précise). **Approchée** : une rue du coin, pas forcément celle du
  bâtiment, sans numéro ; en mer, rien n'est proposé. Hook `use-address-autofill.ts`.
- **Aperçu de la fiche** : « Type · Secteur », le secteur étant ce qui suit la dernière virgule de
  l'adresse ; **sans virgule, l'adresse entière** (une adresse tapée à la main s'y voit).
- **Mise en page demandée en cours de route** (pas dans la maquette) :
  - à partir de `md`, la carte du formulaire de l'étape 2 fait **toute la hauteur de la fenêtre**
    (`100dvh`), l'aperçu de carte remplit ce que les champs laissent (au moins 260 px) ; sur mobile,
    l'aperçu est **carré** ;
  - dans la fenêtre GPS, la carte est **presque carrée**, plafonnée pour que la fenêtre tienne dans
    l'écran (`100dvh` moins 344 px, 480 sur mobile) ; le centrage de cette fenêtre est arrondi au pixel
    (un demi-pixel laissait un joint entre deux tuiles) ;
  - sous `md`, le stepper ne montre que ses pastilles (les noms restent lus par un lecteur d'écran) et
    l'**aperçu de la fiche est masqué** (toutes les étapes).
- **Briques partagées ajoutées** : `NumberField` (le `NumberInput` branché sur React Hook Form, avec
  `deps`), `icon` d'`InputField`, `locale` / `acceptDecimalComma` / `aria-required` de `NumberInput`,
  habillage `BO_NUMBER`.

## Étape 3 — Commercialisation (18/10/2026)

- **Maquette modifiée d'abord, à la demande** (`gnets`). Historique des changements d'avis le même
  jour : (1) « Mode de commercialisation » retiré (tous les biens auraient eu les deux prix) ; (2) la
  « Mise en ligne » devient deux interrupteurs indépendants ; (3) **le mode est rétabli**, à
  l'identique, avec un nouveau comportement des prix (ci-dessous). La maquette a donc : mode, prix,
  deux interrupteurs.
- **Mode de commercialisation** : trois cartes-choix (`ChoiceCardsField`, `indicator="check"`, icônes
  `key` / `tag` / `arrow-left-right`) : **Location**, **Vente**, **Location et vente**, cette
  dernière **par défaut** (`EMPTY_PROPERTY`). La carte choisie se signale par une coche or à droite du
  titre (habillage `BO_CHOICE_MODE`) ; le titre de la section nomme le groupe, son libellé de champ
  n'est que pour le lecteur d'écran.
- **Le mode décide des champs de prix** :
  - **Vente** : « Prix de location » est **grisé** (désactivé, opacité 0,45 avec son libellé et son
    aide, pas d'astérisque), montre **0** ; seul le prix de vente est demandé ;
  - **Location** : « Prix de vente » est grisé de la même façon ; seul le loyer est demandé ;
  - **Location et vente** : les deux sont déverrouillés et obligatoires.
- **Ce qui part en base** : le prix d'un mode non choisi est **0** (`normalize` du schéma), jamais
  `null` ; les deux prix enregistrés sont donc toujours des nombres (`Property.rentalPrice` /
  `salePrice`, `storedPriceField`). Un prix que le mode demande doit être saisi (« Saisissez le prix
  de location. » / « … de vente. ») **et supérieur à 0** (« Le prix doit être supérieur à 0. ») : un 0
  n'est jamais un prix, c'est le « non concerné ».
- **La saisie d'un prix grisé reste en mémoire** (comme la capacité du coffre) : l'écran montre 0 mais
  la valeur du formulaire est gardée ; repasser en « Location et vente » la rend. Un bien enregistré
  qu'on rouvre part avec le prix 0 → champ **vide** (`toFormValues`) : quand le champ se déverrouille,
  il attend une saisie. Griser un champ **efface son message d'erreur** (un prix grisé ne compte plus) ;
  le déverrouiller le remontre s'il est toujours invalide.
- **Schéma** : `commercialMode` et `PROPERTY_COMMERCIAL_MODES` sont rétablis ; `hasRentalPrice(mode)` /
  `hasSalePrice(mode)` (exportés) disent quel prix un mode demande, pour le formulaire comme pour
  `checkConsistency` et `normalize`. Le champ de prix accepte 0 (`min(0)`) ; c'est `checkConsistency`
  qui le refuse pour un prix demandé. Nouveau booléen **`isOnline`** (visible dans le catalogue, vrai par
  défaut) à côté de `isAvailable` (vrai par défaut).
- **Briques partagées** : `ChoiceCardsField` gagne `icon` (par option), `indicator` (`"radio"` par défaut
  ou `"check"`), `iconClassName` et `checkClassName` ; `NumberField` gagne `disabled` (sans erreur
  affichée) et `disabledValue` (la valeur montrée tant qu'il est désactivé, sans toucher au
  formulaire) ; `BO_PRICE` s'estompe quand il est désactivé (`data-[disabled]`).
- **Mise en ligne** : deux `SwitchField` indépendants, **« Mise en ligne »** (« Le bien est visible dans
  le catalogue public dès sa publication ») et **« Bien disponible »** (« Désactivé : le bien reste
  visible dans le catalogue, mais on ne peut ni l'acheter ni le louer »). Ils ne bloquent jamais
  « Continuer ». **Rien n'y est grisé** : couper « Mise en ligne » ne touche pas à « Bien disponible » ;
  griser le second hors ligne est **à confirmer** (non dessiné).
- **Aperçu inchangé** : la pastille « Disponible » suit `isAvailable` et disparaît quand il est coupé ;
  elle ne dit ni « Indisponible » ni « Hors ligne » (à décider avec le catalogue).
- **Mock** : « Villa Vespucci Beach » et « Bureau Downtown » en « Location et vente », « Loft Vinewood
  Hills » et « Maison Grapeseed » en « Vente » (loyer 0), « Garage Strawberry » en « Location » (prix de
  vente 0). Le garage est en ligne mais indisponible, la maison est hors ligne.
- **Pour la future table** : seuls les deux prix suffisent à retrouver le mode (0 = non concerné) ; une
  colonne `commercial_mode` serait redondante. Contrainte utile : `rental_price >= 0 and selling_price
  >= 0 and (rental_price > 0 or selling_price > 0)` (au moins un prix), plutôt que `> 0` partout.
  **À décider** : colonne ou déduction.

## Choix faits faute de précision dans la maquette (à confirmer)

- **« Rédiger » ouvre une fenêtre** (décision du 18/10/2026, à la place de la rédaction dépliée sous la
  ligne que j'avais déduite : la maquette ne dessine que l'état fermé). `PropertyDescriptionModal`
  (`components/modal/`, ouverte par le `ModalProvider`, `size: "lg"`, `disablePointerDismissal`) porte
  un **éditeur de texte riche** (`RichTextEditor`, Markdown, sans limite de longueur : cf. `texte-riche.md`, 18/11/2026) ;
  elle portait d'abord une zone de texte de 5 lignes limitée à 2 000 caractères. C'est un **brouillon** : « Valider » le remet au formulaire et ferme, « Annuler », la croix ou
  Échap l'abandonnent, un clic à côté ne ferme pas. Le bouton dit « Rédiger » (« Modifier » avec un
  texte, dont le nombre de caractères s'affiche sous la ligne : l'aperçu du texte a été supprimé le 18/11/2026). L'éditeur de texte riche
  **markdown** a remplacé la zone de texte (18/11/2026) : seul `PropertyDescriptionModal` a changé (la page
  lui donne `initialValue` et reçoit `onSave`, du Markdown) — cf. `texte-riche.md`.
  Conséquence : `PropertyForm` doit être sous un `ModalProvider` (toujours vrai dans l'app).
- **Prix et capacité du coffre : au moins 1** pour ce qui est demandé : un prix que le mode demande ne
  peut pas valoir 0 (« gratuit » et « non concerné » se confondraient). Le 0 est réservé au « non
  concerné » enregistré. Le champ ramène d'ailleurs un « 0 » tapé à 1, et une valeur démesurée au
  maximum.
- **Coordonnées facultatives** : seule l'adresse est exigée à l'étape 2.
- **Secteur de l'aperçu** (« Appartement · Del Perro ») : ce qui suit la dernière virgule de l'adresse.
- **« Supprimer » en modification** : un bouton au-dessus du stepper, la maquette n'en dessine pas.

## Fidélité à la maquette (étape 1)

Vérifiée dans un navigateur (Chromium, page temporaire à 1128 px, non commitée) contre les cotes de
`maquette/decisions/bo-ajouter-bien.md` : champ de nom 335 × 40 (336 × 40), cartes du coffre 221 × 62
(221 × 60), bande de capacité 686 × 54 (688 × 54), bouton « Continuer » 126 × 36 (125 × 36), écart de
l'astérisque 3 px (3). Écarts restants : la carte du formulaire fait 643 px de haut (630) et l'aperçu
503 (490), des interlignes un peu plus larges que ceux de la maquette (police Geist au lieu d'Inter).

## Où dans le code

- Pages : `properties/page.tsx`, `properties/editor/page.tsx`, `properties/editor/[id]/page.tsx`.
- Socle : `properties/components/form/` (`property-form`, `property-stepper`, `property-preview`,
  `property-action-bar`, `steps/`), hooks `use-property-steps`, `use-property-form`,
  `use-property-completion`, registre des étapes `types/property-step.ts`.
- Mocks : `properties/mocks/properties.mock.ts`, `property-options.mock.ts`. Textes :
  `constants/property.ts`.

## Points ouverts

- **Carte** : tuiles et noms de rues encore chargés depuis GitHub (`decisions/carte.md`).
- **Photos** (étape 4, faite le 19/10/2026, voir [photos-formulaire.md](photos-formulaire.md)) : dépôt,
  collage, retrait, réordonnancement ; reste l'envoi réel, par Uppy et la feature `storage` (URL
  pré-signées, table `medias`), qui n'existe pas encore. **Licence de Swapy** à trancher (GPL-3.0 ou
  commerciale).
- **Brancher le formulaire sur l'API** : fait (le formulaire appelle les routes ; les mocks ne servent plus
  qu'aux tests). La table, les features et les routes sont faites ; leur modèle (colonnes, contraintes, ce
  qui est reporté, dont les **caractéristiques**) est dans [table-properties.md](table-properties.md),
  les photos dans [photos-des-biens.md](photos-des-biens.md). La migration `0008` est générée mais pas
  appliquée à la base de dev (`pnpm db:migrate`).
- **Listes de choix et permissions** : elles appellent `GET /property-types` et
  `GET /property-categories`, qui exigent `property-type:read` et `property-category:read`. Un rôle
  qui a `property:create` sans ces droits verrait des listes vides.
- **Catégorie** : placement (sous le nom, à gauche, la moitié droite de la ligne reste vide) à
  confirmer.
- **À trancher avec la maquette** : les six points de `maquette/decisions/bo-ajouter-bien.md`.
- **Quitter sans enregistrer** : aucune garde sur la navigation.

## Type et adresse facultatifs, catégorie obligatoire (05/11/2026)

Demandé le 05/11/2026 : **`typeId` et `address` ne sont plus obligatoires, `categoryId` le devient.** La galerie du catalogue
range les biens par catégorie (`decisions/galerie.md`) : sans catégorie, un bien n'a de place nulle part.

- **Base** (migration `0028_properties_type_address_optional_category_required`, générée par drizzle-kit) : `type_id` et
  `address` perdent leur `NOT NULL`, `category_id` le gagne. Les clés étrangères restent en `restrict` (un type ou une
  catégorie ne se supprime qu'en douce). **La migration échoue s'il reste un bien sans catégorie** (`SET NOT NULL`) : avant
  de l'appliquer à une autre base, vérifier `select count(*) from properties where category_id is null` et classer ces biens.
- **DTO** (`features/properties/dto/schema.ts`) : `typeId` et `address` sont des champs « facultatifs » du formulaire : vides
  (`""`, blancs) ou `null`, ils s'enregistrent `null` (`optionalTextField`, comme la catégorie l'était) ; absents à la
  création, `null` ; absents d'une modification partielle, inchangés. L'adresse garde son plafond de 150 caractères.
  `categoryId` est obligatoire, **à la création comme à la modification** : on ne retire jamais la catégorie d'un bien
  (`null` ou `""` → « Choisissez une catégorie de bien. »). Le service ne vérifie un type que s'il y en a un, et une catégorie
  toujours (`assertReferences`).
- **Lectures qui perdraient les biens sans type** : toutes les jointures sur `property_types` deviennent **gauches**
  (`options` des biens, transactions, classement du tableau de bord) ; une jointure interne ferait disparaître d'une liste
  la vente d'un bien sans type (et son total ne correspondrait plus). Celle sur `property_categories` des transactions est
  interne (la catégorie est obligatoire).
- **Liste de choix d'une location / vente** (`GET /property-options`) : les biens sans type forment **un dernier groupe**,
  `type: null`, titré « Sans type » dans le formulaire (`TRANSACTION.form.property.noType`). Les types restent rangés par
  nom.
- **Transactions et tableau de bord** : `property.type` (transaction) et `propertyTypeName` (opération récente) peuvent être
  `null` ; `property.category` est toujours un texte. La fiche d'un contrat de client retombe sur la catégorie quand le bien
  n'a pas de type ; l'opération récente n'écrit que le type de transaction.
- **Formulaire** : étape 1, le type perd son astérisque et gagne une croix (`clearable`), la catégorie gagne l'astérisque et
  perd sa croix ; étape 2, l'adresse perd son astérisque (**aucun champ obligatoire** sur cette étape) ; `toFormValues` rend
  `""` pour un type ou une adresse nuls. « Avant publication » : la ligne de l'étape 1 devient « Nom, catégorie et accroche »,
  celle de l'étape 2 « Adresse et localisation (facultatif) » — elle est **faite dès l'ouverture** (rien n'y est exigé ; la
  complétude reste « aucun champ de l'étape n'est en erreur »).
- **Affichage** : le tableau écrit « — » dans « Type » pour un bien sans type ; la carte écrit « Type · Catégorie · Quartier »
  sans la partie manquante (`toPropertyMeta` ; plus de « Sans catégorie », qui ne peut plus arriver) ; `toSector(null)` rend
  `""`.
- **Galerie** : `GalleryOptionPropertySchema.categoryId` est un texte (plus `null`), la fenêtre « Ajouter des biens » n'a plus de
  biens « sans catégorie » à écarter.

## Barre d'action dans la colonne de l'aperçu (05/11/2026)

Demandé le 05/11/2026 : « Précédent » et « Continuer / Enregistrer / Publier le bien » quittent la barre qui courait sous
toute la largeur du formulaire (boutons à droite) pour **le pied de la colonne de l'aperçu** (376 px, à partir de `lg`) :
- la colonne de droite est un conteneur (`PropertyPreview` + `PropertyActionBar`) qui prend **la hauteur de la carte de
  gauche** (la grille n'est plus `items-start`), et la barre y est poussée en bas (`mt-auto`) : elle est **toujours au bas
  de la colonne**, alignée sur le bas de la carte, quelle que soit la hauteur de l'étape ;
- les boutons prennent toute la largeur de la colonne, **`justify-between`** : « Précédent » contre le bord gauche, le bouton
  d'avancement contre le bord droit ; le rappel de règle, quand l'étape en a un, est au-dessus d'eux ;
- sous `lg` la grille n'a qu'une colonne : l'aperçu (visible dès `md`) puis la barre, sous la carte ; sous `md`, l'aperçu est
  masqué et la barre reste seule sous la carte (les deux boutons se partagent la largeur) ;
- **l'étape Photos n'a plus de rappel de règle** (« Au moins une photo est nécessaire pour publier. » supprimée) : la barre
  n'écrit la ligne d'état, icône comprise, que si l'étape a un rappel (`PROPERTY.steps.<étape>.hint` non vide).
Voir aussi `decisions/photos-formulaire.md` (aperçus carrés, deux rangées visibles, hauteur de la carte).
