# Page Marges et taxes

Page en place, branchée sur l'API réelle · 24/10/2026, renommée « Marges et taxes » le 04/11/2026, puis « Marges, taxes et secteurs » le 10/11/2026 (le fichier garde son nom) · `app/(private)/dashboard/(entreprise)/margin-and-taxes/`, maquette `maquette/decisions/bo-comptabilite.md`

## Décision

- **Une page, trois onglets** (10/11/2026 : « Secteurs » ajouté, cf. ci-dessous) : « Marges » (les `transaction_types`, cf. `types-de-transaction.md`), « Taxes » (cf. `taxes.md`) et « Secteurs » (les `zones`, cf. `zones.md`). Route
  `/dashboard/margin-and-taxes`, `APP_PAGES.marginAndTaxes` (la page s'appelait « Comptabilité » dans la maquette, puis « Charges » : route `/dashboard/charges`, `APP_PAGES.charges`). L'onglet
  est dans l'URL (`?view=taxes`, les marges par défaut, rien d'écrit) ; **changer d'onglet efface** page, taille, recherche, tri et
  filtre de l'onglet quitté. Chaque onglet a son nombre, lu par une requête d'une ligne (`pageSize=1`, clé `count` sous le préfixe
  `collection`, donc rechargée avec la liste après une mutation).
- **Droits** : `page.tsx` calcule `{ margin, tax, zone }` × `{ canRead, canCreate, canUpdate, canDelete }` (`transaction-type:*`, `tax:*` et `zone:*`) ;
  l'API refuse vraiment. Un onglet sans droit de lecture n'est pas proposé (le lien `?view=` interdit retombe sur l'autre) ; sans aucun
  droit de lecture, la page l'explique et ne fait aucune requête. Le lien du menu n'est pas protégé (une permission par entrée, et la
  page en demande deux).
- **Tableau partagé `DataTable`**, mode serveur, état dans l'URL. Marges : MARGE · COMMERCIALISATION · SENS · POURCENTAGE (+ « Ajoutée le », « Modifiée le »
  masquées par défaut). Taxes : TAXE (nom, description dessous) · TYPE (« Fixe » ou « Pourcentage », en pastille, masqué sous `sm`) · VALEUR (« 7 % » ou « 500 $ ») · MODIFIÉE LE (+ « Ajoutée le » masquée). **Pas de colonne
  d'exemple ni de montant** (rectification du 24/10/2026). Tri par défaut `createdAt` décroissant, 15 par page. Filtre « Sens » sur les
  marges : `operator` ajouté au DTO de liste de `transaction-types/` (`increase` | `decrease`, absent : tous). **Filtre « Type » sur les
  taxes** (04/11/2026) : `type` ajouté au DTO de liste de `taxes/` (`fixed` | `percent`, absent : toutes), un menu « Tous les types » / « Fixe » /
  « Pourcentage » (`TypeFilter`, même `MenuSelect` que le « Sens ») à gauche de « Colonnes », aussi à côté de la recherche en vue mobile ;
  dans l'URL `?view=taxes&type=fixed`, il ramène en page 1, et **changer d'onglet l'efface** comme `operator`. Une liste vide filtrée propose
  « Effacer les filtres ». Menu « ⋮ » : Modifier,
  Supprimer en dernier ; cases et barre d'actions groupées seulement avec le droit de suppression.
- **Le sens ne repose jamais sur la couleur** : pastille icône + mot (« Augmentation », « Réduction »), signe écrit devant le
  pourcentage (« + 10 % », « − 20 % », vrai signe moins), médaillon teinté.
- **Simulateur** (panneau de 360 px à droite dès `lg`, sous le tableau en dessous) : il suit la ligne cliquée (la première tant qu'aucune
  ne l'est) et calcule sur un prix saisi : deux barres, détail, total, formule en monospace. Le prix de départ est la constante
  `BASE_PRICE` (400) de **`core/pricing.ts`** ; elle sert aussi aux aperçus des deux formulaires.
- **Calcul** : `lib/price-adjustment.ts` (`adjustmentAmount`, `adjustPrice`, `toAdjustmentFormula`), pure et testée.
  `base + sign * round((base * value) / 100)` : le montant est **arrondi au dollar** (`Math.round`), on multiplie avant de diviser.
  Cela tranche le point ouvert d'arrondi de `types-de-transaction.md`.
- **Commercialisation** (26/10/2026, ajoutée après la maquette) : chaque marge est une location ou une vente
  (`commercialMode`, cf. `types-de-transaction.md`). Colonne avec une pastille neutre (clé « Location », étiquette « Vente » : les
  icônes du mode de commercialisation d'un bien ; la couleur reste au sens), aussi sur les cartes mobiles ; dans le formulaire, deux
  cartes « Location » / « Vente » entre le nom et le sens, aucune cochée à l'ajout. Pas de filtre dans l'interface (l'API en a un).
- **Formulaires en fenêtre** (560 px, saisie protégée d'un faux clic, un seul bouton, pas d'« Annuler ») : Nom · Commercialisation · Sens (deux cartes, aucune
  cochée à l'ajout) · Pourcentage (champ numérique avec signe, et curseur qui règle la même valeur) · Aperçu en direct ; la taxe a en plus
  une description facultative. Une description vidée est effacée (le service range le texte vide en `null`).
- **Type d'une taxe** (04/11/2026, ajouté après la maquette, cf. `taxes.md`) : le formulaire a une liste « Type » (`SelectField`, **Fixe** puis
  **Pourcentage**) entre le nom et la valeur, et **un ajout démarre sur « Fixe »** ; une modification repart du type de la taxe. Le champ de la valeur suit
  le type : **Fixe** donne un champ « Montant » en dollars (`AmountField`, de 0 à 1 000 000, sans curseur) dont la valeur est **ajoutée telle
  quelle** au prix ; **Pourcentage** donne le champ « Taux » et son curseur de 0 à 100 (`PercentField`). L'aperçu (« 400 $ → 900 $ », « + 500 $ »,
  `400 + 500 = 900`), le simulateur et les cartes mobiles écrivent la valeur selon le type (`formatTaxValue`) ; l'en-tête de colonne « Taux » devient
  « Valeur ». Passer de Fixe à Pourcentage **vide** la valeur si elle dépasse 100 (500 $ ne devient pas « 500 % »), sinon la garde. Le calcul d'une
  transaction en tient compte (une taxe fixe s'ajoute telle quelle) : cf. `transactions.md`.
- **Mobile (sous `sm`, 40 rem)** : des **cartes remplacent le tableau** (`useIsMobile`, défaut « grand écran » avant l'hydratation) — maquette
  `ONIoK`. De haut en bas : les onglets pleine largeur, la recherche (44 px) avec le filtre « Sens » (marges) ou « Type » (taxes) à côté, le compteur à gauche
  et le tri à droite (« Récentes », « Anciennes », « Nom A–Z », « Pourcentage » : un menu, puisqu'il n'y a plus d'en-têtes à toucher), une
  carte par ligne (médaillon du sens, nom, pastille — ou description pour une taxe —, pourcentage en grand, menu « ⋮ » de 44 px : Modifier,
  Supprimer en dernier), puis la pagination. Même données et même état d'URL que le tableau. Pas de sélection multiple : on supprime carte
  par carte. **Toucher une carte la choisit pour le simulateur**, qui passe sous la liste. « Ajouter » devient un **bouton flottant**
  (`fixed`, hors du `Reveal` animé : un parent `transform` en ferait sa référence). **Pas de ligne d'exemple** sur les cartes, comme les
  colonnes du tableau.
- **Feuille du bas** (maquette `z2ewXv`) : sous `sm`, la fenêtre de formulaire se pose en bas de l'écran (`MOBILE_SHEET_CLASS`,
  `SheetGrabber`, `components/shared/Modals/mobile-sheet.tsx`, passés à `contentClassName` : le `ModalProvider` ne change pas). Le sens se
  choisit par un **contrôle segmenté** de 52 px (`OperatorSegmentedField`) au lieu des deux cartes, avec sa phrase dessous ; le pourcentage a
  des boutons **− / +** de 48 px autour du champ et le curseur en dessous. Dès `sm`, rien ne change.

- **Secteur d'une marge** (10/11/2026, `types-de-transaction.md`, migration `0032_zones`) : l'onglet **Marges** gagne
  - une colonne **« Secteur »** (pastille repère + nom, « — » sans secteur ; masquée sous `sm`, non triable : l'API filtre par secteur, elle ne trie pas) ;
  - un champ **« Secteur »** facultatif dans le formulaire (liste « Aucun secteur » puis chaque secteur, **entre le nom et la commercialisation** ; un
    secteur par marge). **Sans `zone:read`**, ou si les secteurs ne chargent pas, le champ n'existe pas (un message le dit en cas de panne) et le secteur **n'est pas
    envoyé** : la marge garde le sien ; « Aucun secteur » part en `zoneId: null` et la détache. Le secteur actuel de la marge reste un choix même hors de la liste
    (100 secteurs au plus) ;
  - **un bouton « Filtres » qui réunit le secteur et le sens dans un popover** (320 px, calqué sur celui des locations et ventes : brouillon, « Réinitialiser » vide le
    brouillon, « Appliquer » envoie les deux d'un coup, retour en page 1, pastille du nombre de listes actives). **Le secteur est un choix multiple** : une case
    par secteur, « Sans secteur » en premier, l'un ou l'autre (`?zoneIds=a,b`, `none` parmi eux) ; aucune cochée = tous. Il **remplace les menus « Sens » et « Type »
    séparés** des marges (les taxes gardent leur menu « Type »). Sous `sm`, le bouton se pose à côté de la recherche (44 px) ; la carte mobile d'une marge montre
    aussi la pastille de son secteur. `zoneIds` est effacé au changement d'onglet comme les autres filtres.
  - **« Affecter à un secteur »** (10/11/2026) : une action propre à la marge, **dans le menu « ⋮ » de la ligne** (tableau et cartes mobiles) **et dans la barre d'actions
    groupées** (tableau seulement : les cartes n'ont pas de sélection multiple). Ordre : « Affecter à un secteur », « Modifier », puis « Supprimer » **toujours en dernier**
    (barre : « Affecter à un secteur », « Supprimer »). **Une seule fenêtre** (`AssignMarginZoneModal`, ouverte par `useAssignMarginZoneModal`, 480 px, un faux clic à côté
    ne la ferme pas) pour la ligne et la sélection, bâtie sur `ConfirmModalContent` : le titre (« Affecter 3 marges à un secteur »), les noms des marges visées
    (`MarginNamesList`, partagée avec la suppression), puis **un menu déroulant « Secteur »** (`ZoneSelect`, pas une liste de boutons radio : décision du 10/11/2026) qui liste
    chaque secteur par ordre alphabétique puis **« Aucun secteur »** (détache les marges ; le bouton devient « Retirer le secteur » et une phrase l'explique). Pour une
    seule marge, son secteur actuel est marqué **« Actuel » et ne se choisit pas** (il ne changerait rien). Le menu part vide : confirmer exige un choix. Une marge passe par
    `PATCH /transaction-type/[id]` (`assignZone`), plusieurs par `POST /transaction-types/zone` (`assignZoneMany`, toasts de réussite, d'échec partiel et d'échec comme
    la suppression) ; la sélection se vide à la réussite, et **la fenêtre reste ouverte avec le choix fait** si l'API refuse. **Droit : `transaction-type:update` ET
    `zone:read`** (le choix en vient), calculé côté serveur (`canAssignZone` de `MarginAbilities`) : sans lui, ni l'action de ligne ni celle de la barre ; les cases et la
    barre existent dès que l'affectation **ou** la suppression est permise. Toute mutation d'une marge invalide aussi `ZONES.collection` : le nombre de marges de chaque
    secteur (onglet « Secteurs ») et la possibilité de le supprimer en dépendent.
  - **La fenêtre de modification (et d'ajout) est resserrée dès `sm`** (champs de 36 px, cartes et espaces réduits, aperçu plus compact) et **ne dépasse jamais l'écran** :
    `MARGIN_FORM_MODAL_CLASS` (hauteur maximale `100dvh − 2 rem`, elle défile au-delà), posée **aux deux endroits** qui l'ouvrent. Vérifiée à 695 px de haut. La feuille du
    bas mobile garde ses cibles tactiles.
- **Onglet « Secteurs »** (10/11/2026, **sans maquette** : trame reprise de l'onglet Taxes ; `?view=zones`) : `DataTable` branché sur
  `GET /api/v1/zones`, deux colonnes **Secteur** (médaillon repère or, nom, description dessous, « — » sans description) et **Ajouté le**, puis le
  menu « ⋮ » (Modifier, Supprimer en dernier). Recherche (nom et description, 300 ms), **tri par nom ou par date d'ajout** par clic sur l'en-tête
  (un premier clic range de A à Z, ou les plus récents d'abord ; `sortDescFirst` fixé sur les colonnes, sinon TanStack part toujours en
  décroissant en mode serveur), les derniers ajoutés d'abord au départ. Ajouter / modifier : une fenêtre (nom obligatoire, description facultative) ;
  supprimer : une seule confirmation pour la ligne et pour la sélection (« Supprimer 2 secteurs ? »), qui prévient que le secteur disparaît de la fiche
  des employés affectés. Pas de simulateur, pas de filtre, pas de cartes mobiles (le tableau sert à toutes les largeurs). Les clés de requête
  partagent le préfixe `["zones", "collection"]` de la liste de choix de la page Employés : une mutation ici la recharge aussi. Les textes sont dans
  `constants/zone.ts`.

## Où dans le code

- Page : `app/(private)/dashboard/(entreprise)/margin-and-taxes/` (`components/`, `hooks/`, `services/`, `types/`, `tests/`).
- Briques partagées ajoutées : prop `leading` de `DataTable`, `core/pricing.ts`, `lib/price-adjustment.ts`, `constants/{charges,margin,tax}.ts`.
- Tests du type de taxe : `tests/tax-form.test.tsx` (liste « Type » Fixe puis Pourcentage, départ sur Fixe, champ « Montant » ou « Taux » et curseur,
  aperçu, envoi, vidage du montant trop haut), `tests/charges-page.test.tsx` (colonne « Type », valeur en $ ou en %, simulateur d'une taxe fixe,
  filtre « Type » : choix, `type` dans l'URL et la requête, retour en page 1, « Tous les types », « Effacer les filtres », effacement au changement
  d'onglet), `tests/charges-mobile.test.tsx` (carte en dollars, feuille du bas en Pourcentage, filtre « Type »), `tests/taxes-api.test.ts`.
- Tests de l'onglet « Secteurs » : `tests/zones-section.test.tsx` (onglet, droits, recherche, tri, actions, colonne « Marges » et son lien), `zone-form.test.tsx`, `zones-delete.test.tsx` (dont l'avertissement d'un secteur utilisé), `zones-api.test.ts`, `charges-abilities.test.ts`. Tests du secteur d'une marge : `margin-form.test.tsx` (champ, « Aucun secteur », sans droit de lecture), `charges-page.test.tsx` et `charges-mobile.test.tsx` (popover « Filtres », choix multiple, colonne et pastille, ordre des actions de ligne et de barre, droits). Tests de « Affecter à un secteur » : `margins-assign-zone.test.tsx` (fenêtre d'une marge et de plusieurs, secteur actuel, « Aucun secteur », échecs, chargement des secteurs), `charges-abilities.test.ts` (`canAssignZone`) ; côté serveur `features/transaction-types/tests/` et `app/api/v1/(transaction-types)/tests/`.
- API : `app/api/v1/(transaction-types)/`, `app/api/v1/(taxes)/`, `app/api/v1/(zones)/`.

## Points ouverts

- **Simulateur sur mobile** : la maquette n'en dessine pas ; le code le place sous la liste, et toucher une carte le met à jour sans
  que l'écran bouge : il faut descendre pour le voir. À reprendre si ce n'est pas assez découvrable (un lien « Simuler » sur la carte ?).
- **Barre d'onglets du bas de la maquette mobile** : le shell du code n'en a pas (hamburger dans la topbar) ; le bouton flottant se pose
  donc dans le coin de l'écran, sans décalage pour une barre.
- **Modifier par un clic de ligne** : un clic choisit la ligne pour le simulateur, il ne l'ouvre pas ; la modification passe par le menu « ⋮ ».
- **Rôles seedés** : le Manageur et l'Employé n'ont ni `transaction-type:read` ni `tax:read` ; ils voient « Accès restreint ».
