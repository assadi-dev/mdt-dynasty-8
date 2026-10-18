# Biens : éditeur de bien en quatre étapes

Page « Biens » (un lien) en place ; éditeur : **socle des étapes, étapes 1 « Le bien », 2 « Adresse et localisation » et 3 « Commercialisation » en place, étape 4 à venir**, sur **données simulées** · 18/10/2026 · `app/(private)/(gestions)/(agence)/properties/`, `features/properties/dto/schema.ts`

## Décision

- **Deux pages** : `/properties` (liste) et l'éditeur, `/properties/editor` pour **créer** et
  `/properties/editor/[id]` pour **modifier** (même structure, le titre dit « Modifier un bien
  immobilier »). Registre `APP_PAGES` : `properties`, `propertiesEditor`, `propertyEditor(id)`.
- **La liste n'est pas dessinée dans la maquette** : `/properties` ne porte que le bouton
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
- **Type de propriété et catégorie : deux combobox obligatoires** (décision du 18/10/2026). La
  **catégorie** (`property_categories`) est un champ **ajouté à la demande, absent de la maquette** ;
  comme le type, elle est obligatoire (« Choisissez une catégorie. ») et sans croix pour la vider. Ce
  sont des `ComboboxField` : on tape pour filtrer la liste (sans tenir compte de la casse ni des
  accents), « Aucun résultat » si rien ne correspond. La liste « Avant publication » (« Nom, type et
  accroche ») attend donc aussi la catégorie. Elle est posée sur la ligne du dessous, sous le nom, dans la même grille à deux
  colonnes (la maquette n'a que Nom / Type sur cette ligne).
- **Modèle de données** (`features/properties/dto/schema.ts`, relevé de la spec de la maquette) : nom,
  type de propriété (`property_types`), catégorie (`property_categories`, obligatoire), accroche (50 caractères
  au plus), meublé, coffre (`none | onRequest | chest` + capacité en kg), description, adresse,
  coordonnées X / Y (facultatives, les deux ou aucune), **prix de location et prix de vente (les deux
  obligatoires)**, mise en ligne (`isOnline`), disponible (`isAvailable`), photos (au moins une, la
  première est la couverture). Règles inter-champs : capacité exigée avec un coffre ; une capacité sans
  coffre n'a plus de sens et est remise à `null`.
- **Données simulées** (`mocks/properties.mock.ts`) : ni table, ni service, ni route API pour les
  biens. Le mock est **le comportement par défaut** ; `NEXT_PUBLIC_USE_PROPERTIES_MOCK=false` envoie
  les appels vers `/api/v1/property…` (qui n'existent pas encore). C'est l'inverse de `clients`, dont
  la voie réseau existe. La liste des types suit le même drapeau (sa route existe).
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
- **Type des coordonnées : nombre décimal**, gardé à **deux décimales** (`roundCoordinate`, dans le
  schéma : un clic sur la carte en donne bien plus) ; future colonne `double precision`, comme
  `transaction_types.value`. Pas de texte : il ne se compare, ne se trie ni ne se borne. Elles
  s'affichent et se saisissent **comme le jeu les donne**, point décimal sans séparateur de milliers
  (« -1265.42 », `locale` `en-US` du champ) ; une virgule tapée ou collée au clavier français devient
  un point (`acceptDecimalComma` de `NumberInput`), sinon la décimale se perdait.
- **Facultatives, mais ensemble** : l'erreur « Renseignez les deux coordonnées. » s'affiche sous celle
  qui manque, et chaque champ revalide l'autre (`deps` de `NumberField`) : vider la seconde efface
  l'erreur.
- **Aperçu de carte** (`GtaMap`, `decisions/carte.md`) : figé, le repère suit la saisie ; « Ouvrir la
  carte » ouvre la **fenêtre « Coordonnées GPS »** (`PropertyLocationModal`, 680 px, maquette `tYGBN`) :
  un clic pose le repère, zoom `+` / `−`, X et Y à la main, « Valider la position » (exige les deux) ou
  « Annuler ». Brouillon, comme la description. Le formulaire de la fenêtre est en `noValidate` : le
  champ de Base UI rend un `<input type="number" step="1">` caché, et le navigateur refusait « 140.87 ».
- **Aperçu de carte interactif** (demande du 18/10/2026, maquette mise à jour d'abord) : un clic y
  pose le repère (X et Y arrondis), on la fait glisser, on zoome par `+` / `−` (ou en pinçant) et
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

- **Maquette modifiée d'abord, à la demande** (`gnets`) : la section « Mode de commercialisation »
  (Location / Vente / Location et vente) est retirée, **tout bien a un prix de location ET un prix de
  vente** ; la section « Mise en ligne » devient **deux interrupteurs indépendants** (une première
  version à deux cartes-choix a été refusée).
- **Modèle** : `commercialMode` et `PROPERTY_COMMERCIAL_MODES` disparaissent du schéma ; `rentalPrice` et
  `sellingPrice` sont **toujours exigés** (`checkConsistency`, « Saisissez le prix de location. » /
  « … de vente. », chacun sous son champ) ; nouveau booléen **`isOnline`** (visible dans le catalogue,
  vrai par défaut) à côté de `isAvailable` (vrai par défaut). Les types de sortie gardent
  `number | null` pour les prix (le champ numérique vide est `null`), comme `storageCapacity`.
- **Écran** (`PropertyStepCommercial`) : « Prix » (`NumberField` ×2, 44 px, `$`, flèches, astérisque,
  « Entrer la valeur en nombre », habillage `BO_PRICE`), puis « Mise en ligne » : deux `SwitchField` :
  **« Mise en ligne »** (« Le bien est visible dans le catalogue public dès sa publication ») et
  **« Bien disponible »** (« Désactivé : le bien reste visible dans le catalogue, mais on ne peut ni
  l'acheter ni le louer »). Les interrupteurs ne bloquent jamais « Continuer ».
- **Indépendants, rien n'est grisé** : couper « Mise en ligne » ne touche pas à « Bien disponible ». Un
  bien hors ligne et « disponible » est un état sans effet visible ; griser le second interrupteur
  hors ligne est **à confirmer** (non dessiné dans la maquette).
- **Aperçu inchangé** : la pastille « Disponible » suit `isAvailable` et disparaît quand il est coupé ;
  elle ne dit ni « Indisponible » ni « Hors ligne » (à décider avec le catalogue).
- **Mock** : les cinq biens de départ ont leurs deux prix ; « Garage Strawberry » est en ligne mais
  indisponible, « Maison Grapeseed » est hors ligne.

## Choix faits faute de précision dans la maquette (à confirmer)

- **« Rédiger » ouvre une fenêtre** (décision du 18/10/2026, à la place de la rédaction dépliée sous la
  ligne que j'avais déduite : la maquette ne dessine que l'état fermé). `PropertyDescriptionModal`
  (`components/modal/`, ouverte par le `ModalProvider`, `size: "lg"`, `disablePointerDismissal`) porte
  une **zone de texte de 5 lignes, sans redimensionnement** (`rows={5}`, `resize-none`,
  `field-sizing-fixed` : le `Textarea` de shadcn grandit sinon avec son contenu), 2 000 caractères au
  plus. C'est un **brouillon** : « Valider » le remet au formulaire et ferme, « Annuler », la croix ou
  Échap l'abandonnent, un clic à côté ne ferme pas. Le bouton dit « Rédiger » (« Modifier » avec un
  texte, qui s'aperçoit sur deux lignes sous la ligne). **PROVISOIRE** : un éditeur de texte riche
  prenant en charge le **markdown** la remplacera ; seul `PropertyDescriptionModal` change (la page
  lui donne `initialValue` et reçoit `onSave`). Le texte est aujourd'hui du texte brut, sans rendu.
  Conséquence : `PropertyForm` doit être sous un `ModalProvider` (toujours vrai dans l'app).
- **Prix et capacité du coffre : au moins 1** (un prix de 0 est refusé, « gratuit » et « non concerné »
  se confondraient ; le champ ramène d'ailleurs un « 0 » tapé à 1, et une valeur démesurée au maximum).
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

- **Étape 4** : les champs (photos).
- **Carte** : tuiles et noms de rues encore chargés depuis GitHub (`decisions/carte.md`).
- **Photos** (étape 4) : dépôt, collage, retrait, réordonnancement ; les envois passeront par Uppy et
  la feature `storage` (URL pré-signées, table `medias`), qui n'existe pas encore.
- **Feature `properties/`** : table + migration, repositories, service (qui validera `typeId` via
  `PropertyTypesServicesImpl`), routes `/api/v1/property…`, puis `NEXT_PUBLIC_USE_PROPERTIES_MOCK=false`.
- **Listes de choix et permissions** : elles appellent `GET /property-types` et
  `GET /property-categories`, qui exigent `property-type:read` et `property-category:read`. Un rôle
  qui a `property:create` sans ces droits verrait des listes vides.
- **Catégorie** : placement (sous le nom, à gauche, la moitié droite de la ligne reste vide) à
  confirmer.
- **À trancher avec la maquette** : les six points de `maquette/decisions/bo-ajouter-bien.md`.
- **Quitter sans enregistrer** : aucune garde sur la navigation.
