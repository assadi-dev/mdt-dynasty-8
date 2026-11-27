# Liste des locations et ventes (`/sales-locations`)

Tableau, recherche, filtres, suppression, « Ajouter » et « Modifier » en place, branchés sur l'API réelle (26–27/10/2026) · `app/(private)/(agence)/sales-locations/`

Maquette : `maquette/decisions/bo-locations-ventes.md` (frames `QJktN` tableau, `vYimd` sélection + colonnes, `L5HWkI` filtres).
API : `decisions/transactions.md`. Fenêtres d'ajout et de modification : `decisions/formulaire-locations-ventes.md`.

## Décision

La page est le **`DataTable` partagé** (mode serveur, état dans l'URL, `convention-requetes.md` §6), branché sur
`GET /api/v1/transactions`. La route était un espace réservé : `APP_PAGES.transactions` (`/sales-locations`) reçoit une vraie
description (« Locations et ventes de biens aux clients »).

- **Colonnes** (maquette `QJktN`, avec ses cellules à deux lignes) : **Bien** (nom, catégorie dessous ; verrouillée) · **Prix · Secteur** (le total
  « $60 », **le secteur de la marge dessous** — « Nord », ou « Sans secteur » —, 10/11/2026 : il remplace le type de la transaction, « Location LS », qui n'est plus écrit dans
  le tableau mais reste un filtre ; le secteur est lu à chaque lecture par la marge, `transactions.md`) · **Client** (« Prénom Nom », téléphone dessous) · **Vendeur** (initiales dans un
  rond, « Prénom Nom ») · **N° clé** (pastille avec l'icône clé) · **N° facture** (« — » sans facture ; pas de tri, comme la maquette) · **Date**
  (« 06-10-2026 », l'heure dessous) · **Statut** (pastille), puis le menu « ⋮ ». Tri : Bien → `property` (nom), Prix → `total`, Client → `client` (nom de
  famille), Vendeur → `seller` (nom de famille), N° clé → `keyNumber`, Date → `createdAt`, Statut → `status`. Défaut : les plus récentes d'abord,
  10 par page puis 25 et 50.
- **Statuts** : un point et le mot, jamais la couleur seule. En cours **or**, Résilié **rouge** `#F2665C`, Perquisition **bleu** `#7FB2F0`, Disparition
  **orange** `#F0A35A`, Décès **gris** `#B4A891` (`components/table/transaction-tone.ts`, fond à 12 %).
- **Recherche** (400 px, temporisée 300 ms) : « Rechercher un bien, un client, un n° de clé… » — le bien, le client et son téléphone, le vendeur, le
  numéro de clé et la facture.
- **Filtres** : le panneau « Filtres » (320 px, brouillon puis « Appliquer », « Réinitialiser » vide sans appliquer, pastille du nombre de filtres
  actifs) est celui de la page Biens : **`FilterSelect` a été déplacé dans `components/shared/Inputs/filter-select.tsx`** et sert aux deux pages. Quatre
  listes, **dans cet ordre** : **Catégorie** (celle du **bien**, `categoryId`, choix unique), puis **Secteur** (`zoneIds`), **Type** (le type de transaction,
  `transactionTypeIds`) et **Statut** (`statuses`), ces trois-là **à choix multiple** (10/11/2026).
  - **Menu déroulant à choix multiple** : `FilterMultiSelect` (`components/shared/Inputs/filter-multi-select.tsx`, frère de `FilterSelect`, même gabarit de 38 px). Le menu
    **reste ouvert** pour cocher plusieurs choix ; il n'a **pas** de choix « Tous… » (aucun coché = tous). Le bouton écrit « Tous les secteurs » sans choix, le libellé
    s'il n'y en a qu'un, le premier et « +n » sinon, en or dès qu'un choix est coché. Plusieurs valeurs d'une même liste comptent pour **un seul** filtre dans la pastille.
    L'URL les porte en virgules (`?zoneIds=a,b&transactionTypeIds=a,b&statuses=ongoing,terminated`), l'API les lit comme `roleIds` des employés (l'un ou l'autre).
  - **Secteur** : celui de **sa marge** (`transactions.md`) ; « Sans secteur » en premier (`none` : celles dont la marge n'a pas de secteur). La liste des secteurs demande
    `zone:read` : sans ce droit, ou si elle ne charge pas, elle n'est pas proposée (les autres filtres restent). Le tableau n'a **pas** de colonne « Secteur » à part : le
    secteur s'écrit **dans la colonne du prix** (ci-dessous).
  - Les choix de « Catégorie » et de « Type » viennent de l'API (`useTransactionOptions` : `property-categories` et `transaction-types`, donc `property-category:read` et
    `transaction-type:read`) ; le filtre `categoryId` a été ajouté à la liste de `transactions/` pour cela. **`status` et `transactionTypeId` de l'API sont renommés
    `statuses` et `transactionTypeIds`** (listes) : la liste des contrats de la fiche client (un seul statut à la fois) envoie `statuses: [statut]`.
- **Menu « ⋮ »** : « Modifier » (`transaction:update`) puis « Supprimer » (`transaction:delete`), la suppression toujours en dernier ; sans l'un
  ni l'autre, la colonne n'existe pas.
- **Changer le statut** (`transaction:update`, 27/11/2026) : deux entrées, **une seule fenêtre** (`SetTransactionsStatusModal`).
  - Dans la colonne « Statut », **la pastille est un bouton** (filet au survol et au focus) ; sans le droit de modifier, elle reste une simple pastille.
  - Dans la barre d'actions groupées, « Changer le statut », avant « Supprimer ». La barre et les cases existent désormais avec `transaction:update`
    **ou** `transaction:delete`, chaque action restant soumise à la sienne.
  - La fenêtre (480 px, un clic à côté ne la ferme pas, elle défile sur petit écran) rappelle les lignes visées (cinq au plus, avec leur statut actuel
    quand il y en a plusieurs) et propose les cinq statuts : en **liste à choix unique** pour une ligne (pastille), en **menu déroulant** pour la sélection
    multiple (la liste faisait une fenêtre trop haute sous les lignes visées). Le choix part du **statut commun** à toutes les lignes, marqué « Actuel »
    (aucun s'ils diffèrent : le menu affiche « Choisir un statut ») ; **« Appliquer »** attend un statut qui change quelque chose. Rien ne s'écrit avant ce clic.
  - Une ligne passe par `PATCH /transaction/[id]` (échec : la fenêtre reste ouverte), plusieurs par `POST /transactions/status`. La sélection se vide à la
    réussite ; sur un échec, même partiel, elle reste.
- **Suppression** : le menu « ⋮ » d'une ligne et la barre d'actions groupées de la sélection ouvrent **la même fenêtre de confirmation**
  (`DeleteTransactionsModal`, « Eli House — Mitch Crown ») ; une transaction passe par `DELETE /transaction/[id]`, plusieurs par
  `DELETE /transactions`. Cases, menu et barre n'existent qu'avec `transaction:delete`.
- **Menu de la sidebar** : « Locations - Ventes » demandait l'ancienne ressource `transaction:read`, puis `sale-location:read` ; les deux ont été fusionnées sous `transaction:read` (cf. `transactions.md`, « Renommage »). Il demande donc `transaction:read`,
  comme l'API (`components/shared/DashboardLayout/services/navigation.ts`).

## Écarts avec la maquette

- **`vYimd` (sélection et menu « Colonnes ») et `L5HWkI` (filtres) n'ont pas pu être relus** : Pencil n'était pas connecté à ce moment. La barre
  d'actions et le menu « Colonnes » sont ceux, partagés, des autres tableaux ; le panneau de filtres suit celui des biens, dessiné d'après `L5HWkI`.
  À comparer avec les frames. **Pas de rangée de pastilles « filtres actifs »** sous la barre (la maquette en a une, d'après ses notes) : le bouton
  porte le nombre, comme sur la page Biens.
- **Le menu « Colonnes » liste les huit colonnes affichées**, pas les onze champs d'origine : Bien + catégorie, Prix + type, Client + téléphone et
  Date + heure sont fusionnées en une cellule, donc masquées ensemble.
- **« Modifier » et « Ajouter » sont faits** (`decisions/formulaire-locations-ventes.md`, la même fenêtre en trois étapes depuis le 27/11/2026) ; la
  fenêtre de modification n'est pas dessinée. **Pas de ligne
  cliquable** : la modification passe par le menu « ⋮ » (le statut seul se change aussi par sa pastille). La fenêtre « Changer le statut » n'est pas
  dessinée non plus.

## Où dans le code

- Page : `app/(private)/(agence)/sales-locations/` (`components/`, `hooks/`, `services/`, `types/`, `tests/`).
- Textes : `constants/transaction.ts` (`TRANSACTION`). Clés de requête : `TRANSACTIONS`.
- Composant partagé ajouté : `components/shared/Inputs/filter-select.tsx`.

## Points ouverts

- **Rien n'a été vérifié dans un navigateur** : seulement les tests (jsdom) et le typecheck. À regarder avec des données réelles (largeurs des colonnes,
  hauteur de ligne de 68 px, pastilles) et à comparer à `QJktN`.
- **Droits des rôles seedés** : l'Employé et le Manageur n'ont ni `transaction:read` ni `property-category:read` / `transaction-type:read` ; ils ne voient
  pas le lien du menu. Cf. `decisions/transactions.md`.
- **Vue mobile** : non dessinée ; le tableau défile comme les autres listes.
