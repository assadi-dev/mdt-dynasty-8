# Biens : éditeur de bien en quatre étapes

Page « Biens » (un lien) en place ; éditeur : **socle des étapes en place, champs étape par étape**, sur **données simulées** · 18/10/2026 · `app/(private)/(gestions)/(agence)/properties/`, `features/properties/dto/schema.ts`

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
- **Champs : étape par étape.** Étape 1 « Le bien » : prochaine. Les étapes 2, 3 et 4 montrent un
  contenu provisoire (`PropertyStepPlaceholder`) tant que leurs champs ne sont pas construits. **En
  création, « Continuer » reste donc bloqué à l'étape 1** tant que ses champs n'existent pas ; la
  modification (`/properties/editor/mock-property-001`) permet de parcourir les quatre étapes.
- **Modèle de données** (`features/properties/dto/schema.ts`, relevé de la spec de la maquette) : nom,
  type de propriété (`property_types`, **pas de catégorie** dans la maquette), accroche (50 caractères
  au plus), meublé, coffre (`none | onRequest | chest` + capacité en kg), description, adresse,
  coordonnées X / Y (facultatives, les deux ou aucune), mode de commercialisation
  (`rental | sale | both`) et prix selon le mode, disponible, photos (au moins une, la première est la
  couverture). Règles inter-champs : capacité exigée avec un coffre, prix exigé selon le mode ; ce qui
  n'a plus de sens (capacité sans coffre, prix hors du mode) est remis à `null`.
- **Données simulées** (`mocks/properties.mock.ts`) : ni table, ni service, ni route API pour les
  biens. Le mock est **le comportement par défaut** ; `NEXT_PUBLIC_USE_PROPERTIES_MOCK=false` envoie
  les appels vers `/api/v1/property…` (qui n'existent pas encore). C'est l'inverse de `clients`, dont
  la voie réseau existe. La liste des types suit le même drapeau (sa route existe).
- **RBAC** : ressource `property` (`read | create | update | delete`) ajoutée au catalogue,
  **proposition non validée**. Sans `property:create` (ou `property:update`), l'éditeur renvoie vers
  la liste ; « Supprimer » (en modification, hors maquette) est masqué sans `property:delete`.
- **Champs partagés** `SelectField`, `TextareaField`, `SwitchField` ajoutés à
  `components/shared/Inputs/` (habillages `LUX_SELECT`, `LUX_TEXTAREA`, `LUX_SWITCH`).

## Choix faits faute de précision dans la maquette (à confirmer)

- **Mode de commercialisation par défaut : « Location et vente »** (les deux prix, comme la V1).
- **Prix et capacité du coffre : au moins 1** (un prix de 0 est refusé, « gratuit » et « non concerné »
  se confondraient).
- **Coordonnées facultatives** : seule l'adresse est exigée à l'étape 2.
- **Secteur de l'aperçu** (« Appartement · Del Perro ») : ce qui suit la dernière virgule de l'adresse.
- **« Supprimer » en modification** : un bouton au-dessus du stepper, la maquette n'en dessine pas.

## Où dans le code

- Pages : `properties/page.tsx`, `properties/editor/page.tsx`, `properties/editor/[id]/page.tsx`.
- Socle : `properties/components/form/` (`property-form`, `property-stepper`, `property-preview`,
  `property-action-bar`, `steps/`), hooks `use-property-steps`, `use-property-form`,
  `use-property-completion`, registre des étapes `types/property-step.ts`.
- Mocks : `properties/mocks/properties.mock.ts`, `property-options.mock.ts`. Textes :
  `constants/property.ts`.

## Points ouverts

- **Étapes 1 à 4** : les champs, un par un (étape 1 d'abord).
- **Carte** (étape 2) : composant Atlas partagé (`components/shared/`), repère déplaçable, modale GPS.
  La maquette n'en donne ni l'étalonnage (pixels ↔ coordonnées de jeu) ni la source ; à fournir.
- **Photos** (étape 4) : dépôt, collage, retrait, réordonnancement ; les envois passeront par Uppy et
  la feature `storage` (URL pré-signées, table `medias`), qui n'existe pas encore.
- **Feature `properties/`** : table + migration, repositories, service (qui validera `typeId` via
  `PropertyTypesServicesImpl`), routes `/api/v1/property…`, puis `NEXT_PUBLIC_USE_PROPERTIES_MOCK=false`.
- **Liste déroulante des types et permissions** : elle appelle `GET /property-types`, qui exige
  `property-type:read`. Un rôle qui a `property:create` sans ce droit verrait une liste vide.
- **À trancher avec la maquette** : les six points de `maquette/decisions/bo-ajouter-bien.md`.
- **Quitter sans enregistrer** : aucune garde sur la navigation.
