# Fenêtres « Ajouter » et « Modifier » une location / vente

Ajout en trois étapes et modification en place, branchés sur l'API réelle (27/10/2026) · `app/(private)/(agence)/sales-locations/`

Maquette de l'ajout : `maquette/decisions/bo-locations-ventes.md` (frames `DKaWZ` étape 1, `bZR8z` étape 2, `IJQ5o` récapitulatif, `MZ9EF` statut ouvert).
API : `decisions/transactions.md`. Liste : `decisions/liste-des-locations-ventes.md`.

## Décision

**« Ajouter »** (le seul bouton or plein de la page, avec `transaction:create`) ouvre une fenêtre de 640 px (`useCreateTransactionModal`,
`TransactionFormModal`) : médaillon or (clé), « Nouvelle location / vente » et, dessous, « Étape N sur 3 — <nom> ». Un seul schéma pour tout le
formulaire : `createTransactionSchema`, celui de l'API ; « Suivant » ne valide que les champs de l'étape (`TRANSACTION_STEPS`), la touche Entrée
fait comme le bouton. La fenêtre se ferme à la réussite seulement ; un refus du serveur garde la saisie et affiche le toast d'erreur.

1. **Client, bien et taxes** — le **client** est une liste avec **recherche côté serveur** (`RemoteComboboxField`, `filter={null}` de Base UI,
   saisie temporisée 300 ms, 20 résultats) : une agence a trop de clients pour les charger d'un coup ; il montre son téléphone dessous
   (« 555-5959 · téléphone de la fiche client »). Le **bien** vient d'une **route dédiée**, `GET /api/v1/property-options` : les biens **en ligne**
   (`isOnline`), **groupés par type de propriété** (Appartement, Bureau, Garage…) dans l'ordre d'affichage des types, chaque groupe dans l'ordre de
   création des biens — une seule requête, la saisie filtre la liste chargée. Chaque ligne : couverture, nom, pastille du mode. Un bien en ligne
   mais **indisponible** est listé, grisé, avec « Indisponible » et non choisissable (le serveur refuse de le louer ou de le vendre). Les taxes
   sont un **combobox à choix multiples avec recherche** (`MultiComboboxField`, jetons dans l'ordre des choix, nom + description + valeur dans la liste :
   « + 7 % » pour un pourcentage, « + 500 $ » pour une taxe fixe), **aucune choisie** ; une taxe s'ajoute au prix après la marge. Changé le 27/10/2026 à la demande : la maquette
   (`DKaWZ`) dessinait une liste de cases à cocher.
2. **Transaction** — le **type** n'offre que ceux que le bien accepte (`offersCommercialMode` : un bien en « Location et vente » accepte les deux) et
   donne le prix de départ (`basePriceFor` : loyer ou prix de vente). Le **prix de base** s'affiche (« 60 $ », pastille « Loyer du bien »)
   avec « Modifier » pour un prix négocié (pastille « Prix négocié ») et « Reprendre le prix du bien ». Puis statut (cinq pastilles) et n° de facture
   côte à côte, nombre de clés (− / +, de 1 à 99) et numéro de la clé.
3. **Récapitulatif** — « Parties et transaction » en **quatre cases**, une valeur chacune (client, bien, clés et numéro, facture) et « Prix détaillé »
   (`TransactionPriceBreakdown`) : prix du bien, marge (montant en vert), sous-total, une ligne par taxe cochée (en or : « + 7 % du sous-total », ou « + 500 $ · montant fixe » pour une taxe fixe, dont le montant s'ajoute tel quel), total en 22/700. **La formule appliquée
   n'est pas écrite** (retirée à la demande du 27/10/2026 ; la maquette `IJQ5o` la montre en monospace sous le total). **Une ligne sans valeur ne s'affiche pas** : pas de ligne de marge à 0 %, et le sous-total n'apparaît que s'il y a une marge
   **et** une taxe (sinon il répète le prix ou le total). C'est un **aperçu** (`priceBreakdown`) : le serveur recalcule tout.

**Enchaînement des choix** (`useTransactionForm`) : changer de bien garde le type s'il convient encore (le prix est repris du nouveau bien), sinon le
vide ; changer de type reprend le prix du bien. Le client et le bien choisis sont gardés **en entier** à côté du formulaire (qui ne tient que des ids) :
l'étape 2 en tire types et prix, le récapitulatif les affiche.

**« Modifier »** (menu « ⋮ », avec `transaction:update`, avant « Supprimer ») ouvre une fenêtre de 560 px sans étapes : le bien, le client, le type et
le total en lecture seule, puis les quatre champs que l'API laisse changer — **statut, n° de facture, nombre de clés, numéro de la clé** — qui sont les
mêmes composants que l'étape 2 (`TransactionDetailsFields`). Le client, le bien, le type, le prix, la marge et les taxes sont **figés** à
l'enregistrement (un prix faux se corrige en supprimant la transaction et en la refaisant). « Enregistrer » est grisé tant que rien ne change et
**seuls les champs touchés partent** (un collègue qui a changé un autre champ n'est pas écrasé).

## Beaucoup de taxes : la fenêtre ne grandit pas (27/10/2026)

Sans plafond, la fenêtre dépassait l'écran à partir de quelques taxes (une ligne de ~40 px chacune au récapitulatif, des jetons qui passent à la
ligne à l'étape 1) et « Enregistrer » devenait inaccessible. Trois mesures, validées ensemble :
1. **Hauteur plafonnée** (`useCreateTransactionModal`) : `max-h-[calc(100dvh-2rem)]` sur ordinateur (la feuille mobile a déjà ses 92 %), la fenêtre est
   une colonne. L'en-tête, la barre d'étapes et le pied (« Précédent » / « Suivant » / « Enregistrer ») restent en place ; **seul le corps du
   formulaire défile** (`data-slot="transaction-form-body"`, marges négatives et remplissage pour ne pas rogner le halo de focus).
2. **Récapitulatif : au-delà de 3 taxes, une ligne « Taxes (4) ▾ »** qui porte leur somme (« + 14 $ ») et se déplie (fermée à l'ouverture,
   `aria-expanded`) ; dépliées, les taxes se retrouvent dessous, en retrait. Jusqu'à 3, une ligne chacune comme avant. Le sous-total et le total
   restent toujours visibles (`TransactionPriceBreakdown`, `TAXES_COLLAPSE_ABOVE`).
3. **Étape 1 : trois jetons au plus** dans le champ « Taxes », puis « +2 autres » (`MultiComboboxField`, `maxVisibleChips`) : le champ garde une hauteur
   stable. Les taxes cachées restent choisies ; la liste les coche, on les retire depuis elle.

## Écarts avec la maquette

- **La ligne « Prix du bien » n'a pas de texte en dessous** (la maquette écrit « Loyer · Eli House », la page affichait aussi « Prix négocié » quand le
  prix avait été changé) : retiré à la demande du 27/10/2026. Le prix négocié reste signalé à l'étape 2, par la pastille du prix de base.
- **Le client et le bien n'ont plus de texte en dessous** dans le récapitulatif (la maquette `IJQ5o` y met le téléphone et le type) : retiré à la demande
  du 27/10/2026. Le téléphone se lit déjà sous le champ « Client » de l'étape 1.
- **Le récapitulatif n'a que quatre cases** : « Vendeur » et « Statut » ont été retirés à la demande du 27/10/2026 (la maquette `IJQ5o` en dessinait
  six). Le vendeur reste l'employé connecté, pris par le serveur ; le statut choisi à l'étape 2 est toujours envoyé.
- **La fenêtre de modification n'est pas dessinée** : elle est déduite de l'étape 2 (mêmes champs) et du pied des autres fenêtres. À dessiner puis
  comparer.
- **Pencil n'était pas connecté** pendant ce travail : les trois frames de l'ajout n'ont pas été relues, tout vient de la fiche
  `maquette/decisions/bo-locations-ventes.md`. Les largeurs, rayons et pastilles sont à comparer aux frames.
- **Montants en « 60 $ »** dans la fenêtre (comme la maquette), alors que le tableau écrit « $60 » (sa propre maquette).
- **Hauteur** : la maquette note 579 à 611 px selon l'étape ; `StepTransition` **anime** la hauteur au lieu de la fixer, la fenêtre ne saute pas.
- **Version mobile non dessinée** : sous `sm`, la fenêtre se pose en bas de l'écran (feuille, `MOBILE_SHEET_CLASS`, comme Marges et taxes) et les étapes
  sont des pastilles seules.
- **Les taxes ne sont plus une liste de cases** (voir l'étape 1) : à reporter dans la frame `DKaWZ`.
- Le rappel centré du pied est « * Champ obligatoire » aux étapes 1 et 2, « La marge et les taxes sont figées à l'enregistrement. » à la dernière.

## Où dans le code

- Fenêtres : `components/modal/{transaction-form-modal,edit-transaction-modal}.tsx`, ouvertes par `hooks/use-create-transaction-modal.tsx` et
  `hooks/use-transaction-row-actions.tsx`.
- Formulaires : `components/form/` (`transaction-form`, `transaction-edit-form`, `steps/`, champs `client-field`, `property-field`,
  `remote-combobox-field` (le client), `tax-field`, `base-price-field`, `key-count-field`, `rich-select-field`, `transaction-price-breakdown`).
- Hooks : `use-transaction-form` (état des trois étapes), `use-transaction-edit-form`, `use-transaction-form-options` (types, taxes), `use-transaction-mutation` (`create`, `update`, `remove`, `removeMany`).
- **`hooks/use-form-steps.ts`** (racine) : le hook d'étapes de l'éditeur de bien, rendu générique (`count`) ; `usePropertySteps` l'appelle.
- Textes : `constants/transaction.ts` (`TRANSACTION.form`). Tests : `tests/transaction-form.test.tsx` (liste des taxes avec leur valeur, taxe fixe au récapitulatif et à l'enregistrement : « + 500 $ · montant fixe », total, pourcentage calculé sur le sous-total et non sur le montant fixe, prix négocié) et `tests/transaction-price-breakdown.test.tsx` (ligne d'une taxe fixe, mélange fixe et pourcentage, groupe au-delà de trois taxes).
- **`components/shared/Inputs/multi-combobox-field.tsx`** : champ à choix multiples réutilisable (branché sur React Hook Form, comme `ComboboxField`), bâti sur
  les jetons déjà présents dans `components/ui/combobox.tsx` (`ComboboxChips`, `ComboboxChip`) — rien n'a été ajouté depuis un registre : le registre `@diceui`
  propose un combobox à choix multiples, mais d'une autre pile (Radix). `ComboboxChip` reçoit `removeLabel` (nom accessible de la croix). Habillage :
  `BO_MULTI_COMBOBOX`. Tests : `components/shared/Inputs/tests/multi-combobox-field.test.tsx`.

## La route des biens (`GET /api/v1/property-options`)

Créée le 27/10/2026 pour ce champ (`properties/services.ts` → `options`, `property:read`) : la liste de choix n'est pas la liste de la page Biens.
- **Condition** : `isOnline = true` (demande du 27/10/2026), non supprimé. La disponibilité n'est **pas** un filtre : `isAvailable` est dans la
  réponse et le champ grise les biens indisponibles. (Auparavant le champ ne proposait que les biens disponibles.)
- **Réponse** (pas de pagination ni de paramètre, `PropertyOptionGroupsSchema`) : `[{ type: { id, name }, properties: [{ id, name,
  commercialMode, rentalPrice, salePrice, isAvailable, coverUrl }] }]`. De quoi choisir et chiffrer (le mode et les deux prix donnent les types
  proposés et le prix de départ) et afficher une vignette.
- **Groupement** (rectifié le 27/10/2026 : d'abord par catégorie, puis par **type de propriété** — `property_types`) : un bien peut n'avoir aucun type
  (facultatif depuis le 05/11/2026) : ces biens forment **un dernier groupe « Sans type »** (`type: null`). Un type supprimé en douce garde ses biens (ils restent lisibles : pas de filtre sur son `deletedAt`).
- **Ordre** : `ORDER BY` type (`position`, l'ordre d'affichage des types, repris de la V1 ; `id` en départage), puis bien (`createdAt`, `id`), en
  ascendant. Les groupes suivent la `position` des types plutôt que leur date de création : un seed crée tous les types d'un coup, leur date ne
  les départagerait pas, alors que `position` est l'ordre voulu (Appartement avant Bureau…).
- **Couverture** : `coverUrl` est l'adresse signée de la photo de rang 1 (`PropertyPhotosServicesImpl.coverUrls`, une requête `DISTINCT ON`,
  adresses calculées sans appel au stockage). Les listes paginées de la page Biens, elles, ne signent aucune photo : leurs vignettes n'ont pas d'`url`.
- **Pas de plafond** : la route rend tous les biens en ligne. À borner (ou à repasser en recherche côté serveur) si l'agence en compte un jour des
  milliers.
- Côté page : `fetchPropertyOptionsApi` (`properties.api.ts`), clé `PROPERTIES.options` (sous `collection` : mettre un bien en ligne ou hors
  ligne la recharge), `useFetchPropertyOptions`.

## Points ouverts

- **Droits des rôles seedés** : créer une transaction demande `transaction:create` **et** de pouvoir lire `client:read`, `property:read`,
  `transaction-type:read` et `tax:read` (les listes de la fenêtre). L'Employé et le Manageur seedés n'ont que `client:read` et
  `property:read` : ils ne pourraient ni créer ni charger les types de transaction et les taxes. À trancher : leur accorder ces droits, ou lire ces listes
  depuis le service de la feature.
- **Rien n'a été vérifié dans un navigateur** (l'extension n'était pas connectée) : seulement les tests (jsdom) et le typecheck. À regarder en vrai :
  listes déroulantes avec recherche, glissement entre étapes, feuille mobile.
- La liste des biens n'est pas filtrée par recherche côté serveur : si l'agence grandit, le plafond de la route sera à trancher (voir plus haut).
- Un client **décédé** (`isDead`) reste proposé : aucune règle n'a été décidée.
- `CommercialModeBadge` et les tons de sens viennent de la page Marges et taxes (import entre pages) : à promouvoir dans `components/shared/` si une troisième
  page s'en sert.
