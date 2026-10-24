# Page Charges

Page en place, branchée sur l'API réelle · 24/10/2026 · `app/(private)/(entreprise)/charges/`, maquette `maquette/decisions/bo-comptabilite.md`

## Décision

- **Une page, deux onglets** : « Marges » (les `transaction_types`, cf. `types-de-transaction.md`) et « Taxes » (cf. `taxes.md`). Route
  `/charges`, `APP_PAGES.charges` (la page s'appelait « Comptabilité » dans la maquette et la première version du registre). L'onglet
  est dans l'URL (`?view=taxes`, les marges par défaut, rien d'écrit) ; **changer d'onglet efface** page, taille, recherche, tri et
  filtre de l'onglet quitté. Chaque onglet a son nombre, lu par une requête d'une ligne (`pageSize=1`, clé `count` sous le préfixe
  `collection`, donc rechargée avec la liste après une mutation).
- **Droits** : `page.tsx` calcule `{ margin, tax }` × `{ canRead, canCreate, canUpdate, canDelete }` (`transaction-type:*` et `tax:*`) ;
  l'API refuse vraiment. Un onglet sans droit de lecture n'est pas proposé (le lien `?view=` interdit retombe sur l'autre) ; sans aucun
  droit de lecture, la page l'explique et ne fait aucune requête. Le lien du menu n'est pas protégé (une permission par entrée, et la
  page en demande deux).
- **Tableau partagé `DataTable`**, mode serveur, état dans l'URL. Marges : MARGE · SENS · POURCENTAGE (+ « Ajoutée le », « Modifiée le »
  masquées par défaut). Taxes : TAXE (nom, description dessous) · TAUX · MODIFIÉE LE (+ « Ajoutée le » masquée). **Pas de colonne
  d'exemple ni de montant** (rectification du 24/10/2026). Tri par défaut `createdAt` décroissant, 15 par page. Filtre « Sens » sur les
  marges : `operator` ajouté au DTO de liste de `transaction-types/` (`increase` | `decrease`, absent : tous). Menu « ⋮ » : Modifier,
  Supprimer en dernier ; cases et barre d'actions groupées seulement avec le droit de suppression.
- **Le sens ne repose jamais sur la couleur** : pastille icône + mot (« Augmentation », « Réduction »), signe écrit devant le
  pourcentage (« + 10 % », « − 20 % », vrai signe moins), médaillon teinté.
- **Simulateur** (panneau de 360 px à droite dès `lg`, sous le tableau en dessous) : il suit la ligne cliquée (la première tant qu'aucune
  ne l'est) et calcule sur un prix saisi : deux barres, détail, total, formule en monospace. Le prix de départ est la constante
  `BASE_PRICE` (400) de **`core/pricing.ts`** ; elle sert aussi aux aperçus des deux formulaires.
- **Calcul** : `lib/price-adjustment.ts` (`adjustmentAmount`, `adjustPrice`, `toAdjustmentFormula`), pure et testée.
  `base + sign * round((base * value) / 100)` : le montant est **arrondi au dollar** (`Math.round`), on multiplie avant de diviser.
  Cela tranche le point ouvert d'arrondi de `types-de-transaction.md`.
- **Formulaires en fenêtre** (560 px, saisie protégée d'un faux clic, un seul bouton, pas d'« Annuler ») : Nom · Sens (deux cartes, aucune
  cochée à l'ajout) · Pourcentage (champ numérique avec signe, et curseur qui règle la même valeur) · Aperçu en direct ; la taxe a en plus
  une description facultative. Une description vidée est effacée (le service range le texte vide en `null`).
- **Mobile** : le tableau reste un tableau, mais « Sens », les dates et la colonne d'actions secondaires se masquent sous `sm` (le sens
  s'écrit alors sous le nom) ; les onglets passent pleine largeur au-dessus de la recherche (slot `leading` de `DataTable`).

## Où dans le code

- Page : `app/(private)/(entreprise)/charges/` (`components/`, `hooks/`, `services/`, `types/`, `tests/`).
- Briques partagées ajoutées : prop `leading` de `DataTable`, `core/pricing.ts`, `lib/price-adjustment.ts`, `constants/{charges,margin,tax}.ts`.
- API : `app/api/v1/(transaction-types)/`, `app/api/v1/(taxes)/`.

## Points ouverts

- **Maquette mobile** : les cartes gardent « Sur un bien à 400 $ → 320 $ » ; le code n'affiche aucun exemple dans la liste.
- **Vue cartes mobile** : le code garde un tableau resserré ; les cartes de la maquette (`ONIoK`) et la feuille du bas (`z2ewXv`) ne sont
  pas implémentées (la fenêtre de formulaire sert aussi sur mobile).
- **Modifier par un clic de ligne** : un clic choisit la ligne pour le simulateur, il ne l'ouvre pas ; la modification passe par le menu « ⋮ ».
- **Rôles seedés** : le Manageur et l'Employé n'ont ni `transaction-type:read` ni `tax:read` ; ils voient « Accès restreint ».
