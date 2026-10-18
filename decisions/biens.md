# Biens : éditeur de bien

Page « Biens » (un lien) et éditeur création / modification en place, sur **données simulées** · 18/10/2026 · `app/(private)/(gestions)/(agence)/properties/`, `features/properties/dto/schema.ts`

## Décision

- **Deux pages** : `/properties` (liste) et l'éditeur, `/properties/editor` pour **créer** et
  `/properties/editor/[id]` pour **modifier**. Les deux montrent le même `PropertyForm`. Registre
  `APP_PAGES` : `properties`, `propertiesEditor`, `propertyEditor(id)`.
- **La liste n'est pas dessinée dans la maquette** : `/properties` ne porte que le bouton
  « Ajouter un bien », sous un état vide. C'est un **lien** (`Link` + `buttonVariants`), pas un
  `<Button render={<Link />}>` : la doc shadcn le déconseille pour Base UI, dont le `Button` pose
  `role="button"` et masque le rôle « lien » de l'ancre.
- **Maquette de l'éditeur non lue** (Pencil inaccessible pendant la session). Les champs sont une
  **proposition**, à corriger : nom, type (`property_types`), catégorie facultative
  (`property_categories`), adresse, description facultative, prix (dollars, entier), publié
  (oui / non, `false` par défaut). **Pas de photos** : la feature `storage` n'existe pas encore.
- **Données simulées** (`mocks/properties.mock.ts`) : ni table, ni service, ni route API pour les
  biens. Le mock est **le comportement par défaut** ; `NEXT_PUBLIC_USE_PROPERTIES_MOCK=false` envoie
  les appels vers `/api/v1/property…` (qui n'existent pas encore). C'est l'inverse de `clients`,
  dont la voie réseau existe. Les listes de types et de catégories du formulaire suivent le même
  drapeau (leurs routes, elles, existent).
- **Schéma partagé** : `features/properties/dto/schema.ts` ne contient que le Zod (entité, création,
  modification partielle). Le formulaire, le mock et la future API s'y réfèrent : une seule source
  de vérité.
- **Formulaire et fenêtres réutilisables** (`properties/components/`) : `PropertyForm` ne sait pas où
  il est (`onSuccess`, `onCancel`), `PropertyFormModal` le pose dans la fenêtre unique de l'app,
  `DeletePropertyModal` confirme une suppression. L'éditeur revient à la liste après un
  enregistrement, une annulation ou une suppression.
- **Trois champs partagés** ajoutés à `components/shared/Inputs/` : `SelectField`, `TextareaField`,
  `SwitchField` (branchés sur React Hook Form), avec leurs habillages `LUX_SELECT`, `LUX_TEXTAREA`,
  `LUX_SWITCH`.
- **RBAC** : ressource `property` (`read | create | update | delete`) ajoutée au catalogue,
  **proposition non validée**. Sans `property:create` (ou `property:update`), l'éditeur renvoie vers
  la liste ; « Supprimer » est masqué sans `property:delete`.

## Pourquoi

- Mock d'abord (choix de cette session) : on valide l'écran et le formulaire avant de figer la table.
  Passer à l'API réelle ne touche que `properties.api.ts` et `mocks/`.
- Le prix passe par un champ texte (chiffres seulement) puis le schéma le convertit. `integerParam`
  (`core/params`) ne convient pas ici : son message français est sur l'union, mais le resolver de
  React Hook Form affiche l'erreur imbriquée, en anglais. Le schéma du prix porte donc le message
  sur chaque branche (couvert par `features/properties/tests/schema.test.ts`).

## Où dans le code

- Pages : `properties/page.tsx`, `properties/editor/page.tsx`, `properties/editor/[id]/page.tsx`.
- Formulaire : `properties/components/form/property-form.tsx`, hooks `use-property-form`,
  `use-property-mutation`, `use-fetch-property`, `use-property-options`.
- Mocks : `properties/mocks/properties.mock.ts`, `property-options.mock.ts`. Textes :
  `constants/property.ts`.

## Points ouverts

- **Maquette** : lire le frame de l'éditeur et de la liste, corriger les champs, consigner dans
  `maquette/decisions/`.
- **Feature `properties/`** : table + migration, repositories, service (qui validera `typeId` et
  `categoryId` via `PropertyTypesServicesImpl` / `PropertyCategoriesServicesImpl`), routes
  `/api/v1/property…`, puis `NEXT_PUBLIC_USE_PROPERTIES_MOCK=false`.
- **Listes déroulantes et permissions** : elles appellent `GET /property-types` et
  `/property-categories`, qui exigent `property-type:read` / `property-category:read`. Un rôle qui a
  `property:create` sans ces droits verrait des listes vides ; une lecture dédiée à l'éditeur reste à
  décider.
- **Photos**, **suppression de plusieurs biens** (avec la liste), **quitter sans enregistrer**
  (aucune garde sur la navigation) : à traiter plus tard.
- `ClientForm` garde son interrupteur « Personnage décédé » en ligne : il pourrait adopter
  `SwitchField`.
