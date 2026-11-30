---
name: project-bo-locations-ventes
description: "BO \"Locations - Ventes\" page built in maquette/pencil-new.pen as a TABLE (exception to the cards rule), 3 state frames, merged-cell column layout"
metadata:
  node_type: memory
  type: project
  originSessionId: d0a6f9f1-5763-40af-a083-40493850a710
  modified: 2026-10-06T16:03:25.483Z
---

Built 2026-10-06 in `maquette/pencil-new.pen` from a screenshot of the old page (`/tableau-de-board/gestion-des-locations-et-ventes`). Three frames below the BO column at x 12520:
- `QJktN` "BO Locations - Ventes V4" (default, sorted by Date ↓)
- `vYimd` "... - Sélection active + Colonnes" (2 rows checked, header checkbox = indeterminate, selection bar, Colonnes menu open with N° Facture unchecked and hidden)
- `L5HWkI` "... - Filtres" (Filtres popover: Catégorie / Type / Statut selects + active-filter chip row)

Shell copied from the superseded Clients table draft `ka3NI`.

**Why table, not cards:** the user explicitly asked for a "Colonnes" button and per-column sorting, which only make sense on a table. This overrides the BO "cards for lists" rule for this page.

**How to apply:** keeping the 11 original fields at 1128px wide meant merging cells. Bien + Catégorie are in one cell, Prix + Type in another, Client + Téléphone in another, and Date + heure in another. The Colonnes menu still lists the 11 original fields. Filter values for Statut and Type beyond "En cours" are unknown, so don't invent options. Reuse this layout for other dense BO lists that need sorting or column toggles.

## Fenêtre « Ajouter une location / vente » (dessinée le 26/10/2026)

Trois frames 1440 × 835 à droite des trames de la liste (x = 14080), la liste en fond sous le voile (`Modal Overlay`, `#0B0908B8`,
flou 6) ; fenêtre de **640 px** (styles de la modale des marges `o9VV7` : `$bo-card`, rayon 16, trait or `#C9A24B40`).

| Frame | ID | Étape |
|---|---|---|
| BO Locations - Ventes V4 — Modale Ajouter · Étape 1 Client, bien et taxes | `DKaWZ` | 1 |
| BO Locations - Ventes V4 — Modale Ajouter · Étape 2 Transaction | `bZR8z` | 2 |
| BO Locations - Ventes V4 — Modale Ajouter · Étape 3 Récapitulatif | `IJQ5o` | 3 |

- **Formulaire en 3 étapes dans la fenêtre** (décidé le 26/10/2026, à la place du formulaire unique d'abord proposé : il y a trop de
  champs, la fenêtre ne doit pas défiler). En-tête : médaillon or (`key-round`), titre « Nouvelle location / vente », sous-titre
  « Étape N sur 3 — <nom> », croix. Dessous, une **barre d'étapes** : trois pastilles numérotées de 22 px reliées par un trait ; l'étape
  en cours est pleine or (chiffre `$lux-ink`, libellé en 600), une étape faite a un fond or pâle et une coche, une étape à venir est
  grise. Pied : « Précédent » (contour, **opacité 0,45 à l'étape 1**), un rappel centré, puis « Suivant » (or, flèche) ou
  « Enregistrer » (or, coche) à la dernière étape — le seul bouton or de la fenêtre. « Suivant » ne valide que les champs de l'étape
  (un seul schéma pour tout le formulaire).
  1. **Client, bien et taxes** (`DKaWZ`) : **Client*** (liste avec recherche : avatar aux initiales, « Prénom Nom », chevrons ; son
     téléphone dessous, en lecture seule : « 555-5959 · téléphone de la fiche client ») · **Bien immobilier*** (liste avec recherche,
     52 px : vignette, nom, catégorie, pastille du mode « Location et vente ») · **Taxes** (facultatif) : une liste encadrée, une ligne
     par taxe (case, nom, description, « + 7 % » à droite), **aucune cochée** à l'ouverture (la maquette en coche une pour montrer
     l'état : fond or pâle, taux en or) ; aide « Cochez les taxes qui s'appliquent : elles s'ajoutent au prix après la marge. »
     — **remplacée le 27/10/2026 dans le code** par un combobox à choix multiples avec recherche (jetons or, liste avec nom, description et taux) ; la frame `DKaWZ` est à redessiner
  2. **Transaction** (`bZR8z`) : **Type de transaction*** (seulement ceux que le bien accepte ; pastilles « Location » et « + 10 % »
     dans le champ ; aide « Seuls les types que ce bien accepte sont proposés… ») · **Prix de base*** (« 60 $ » en 16/700, pastille
     « Loyer du bien », bouton « Modifier » au crayon ; repris du bien selon le type, modifiable pour un prix négocié) · **Statut*** et
     **N° de facture** (facultatif) côte à côte · **Nombre de clés*** (avec − / +) et **Numéro de la clé*** côte à côte.
     — **ajouté le 30/11/2026 dans le code** : une carte « Prix total » (le montant seul, cadre or pâle du « Prix détaillé ») sous ces champs ; la frame
     `bZR8z` est à redessiner
  3. **Récapitulatif** (`IJQ5o`) : « PARTIES ET TRANSACTION » en six cases (Client + téléphone, Bien + type, Vendeur « Vous », Clés +
     numéro, Statut, Facture ; **dans le code, quatre cases** : Vendeur et Statut retirés le 27/10/2026, et le téléphone du client et le type sous le bien aussi) ; « PRIX DÉTAILLÉ » dans un cadre or pâle : Prix du bien (« Loyer · Eli House » — **retiré dans le code le 27/10/2026**) · Marge (nom, « + 10 % »,
     montant en vert) · **Sous-total** (trait au-dessus) · une ligne par taxe cochée (« + 7 % du sous-total », montant en or) · **Total**
     (22/700, or, trait au-dessus) ; la formule en monospace dessous (**retirée dans le code le 27/10/2026**). Une ligne sans valeur (marge à 0, aucune taxe) ne s'affiche pas.
- **Le type de transaction choisit le prix** : chaque type est une location ou une vente (`transaction_types.commercialMode`). Une fois
  le bien et le type choisis, le loyer (location) ou le prix de vente (vente) du bien s'affiche (`basePriceFor`,
  `lib/price-adjustment.ts`). Seuls les types que le bien accepte sont proposés (`offersCommercialMode` : un bien en
  « Location et vente » accepte les deux).
- **Règles tranchées le 26/10/2026** :
  - **Calcul : marge, puis taxes sur le prix après marge.** Prix du bien → `adjustPrice(base, marge)` = sous-total → chaque taxe
    cochée = `adjustmentAmount(sous-total, taux)`, additionnées. Ex. de la maquette : 60 $ + 10 % = 66 $, taxe 7 % de 66 = 4,62 → 5 $,
    total 71 $ (arrondi au dollar).
  - **Taxes au choix, à l'étape 1**, aucune cochée à l'ouverture.
  - **Non dessiné (04/11/2026) : la taxe fixe.** Une taxe peut être un montant fixe en dollars (`decisions/taxes.md`) : sa valeur s'écrit « + 500 $ » dans
    la liste de l'étape 1, et sa ligne du récapitulatif « + 500 $ · montant fixe » (au lieu de « + 7 % du sous-total »), montant en or ; le montant
    s'ajoute tel quel, un pourcentage continue de se calculer sur le sous-total. À dessiner dans `DKaWZ` et `IJQ5o`.
  - **Vendeur : toujours l'employé connecté**, pas de champ dans le formulaire (le serveur le prend de la session).
  - **Le bien ne change pas de disponibilité** à l'enregistrement : elle se gère à la main depuis la page Biens.
  - **La marge et les taxes choisies sont enregistrées avec la transaction** (nom, pourcentage, sens, montant), dans une table propre
    aux transactions, **pas encore définie** : modifier une marge ou une taxe dans Marges et taxes ne change pas une transaction passée.
- **Statuts d'une transaction** (repris de la V1, 26/10/2026) : **En cours** (défaut à la création), **Résilié**, **Perquisition**,
  **Disparition**, **Décès** — dans cet ordre, aucun autre. Valeurs proposées pour l'enum : `ongoing`, `terminated`, `investigation` (d'abord `search`, renommé le 19/11/2026),
  `missing`, `deceased` (libellés dans `constants/`). Ce sont aussi les choix du filtre « Statut » de la liste (`L5HWkI`).
  **Pastilles** (point + mot, fond à 12 %) : En cours **or** (`$bo-accent`), Résilié **rouge** `#F2665C`, Perquisition **bleu**
  `#7FB2F0`, Disparition **orange** `#F0A35A`, Décès **gris** `#B4A891` (gris plutôt que corail, trop proche du rouge). Les cinq
  sont montrées dans `QJktN` (une par ligne) et dans la liste ouverte de l'étape 2, frame **`MZ9EF`** (« Étape 2 · Statut ouvert »,
  x = 15640) : chaque option est sa pastille, l'option choisie a un fond et une coche or, le champ ouvert a un contour or.
- **Données de la maquette (fictives)** : client, bien, clé et prix repris des lignes de `QJktN` ; « Location LS » à + 10 % et les
  trois taxes (luxe 10 %, vente 7 %, foncière 3 %) sont les valeurs d'illustration de `bo-comptabilite.md`.
- **Changements visuels du code à reporter dans les frames** (demande du 27/10/2026, voir `decisions/formulaire-locations-ventes.md`) : étape 1 : champ « Taxes » en combobox à choix multiples (jetons or, « +N autres » au-delà de 3), le bien groupé par type de propriété ; récapitulatif : quatre cases sans texte sous le client ni le bien, ni vendeur, ni statut, pas de formule, pas de texte sous « Prix du bien », taxes regroupées sur « Taxes (N) ▾ » au-delà de 3 ; fenêtre : en-tête, barre d'étapes et pied fixes, corps qui défile.
- **Implémentée le 27/10/2026** (`decisions/formulaire-locations-ventes.md`) ; la fenêtre de **modification** reprend ces trois étapes (27/11/2026),
  préremplies, et n'est pas dessinée à part : pastille « Prix enregistré », groupe « Bien actuel » et rappel du pied à reporter.
- Points ouverts : ~~schéma de la table des transactions~~ (fait : `transactions`) ; **hauteur de la fenêtre** différente d'une étape à l'autre (579 à 611 px) — fixer une hauteur commune dans le code
  pour qu'elle ne saute pas ; **version mobile** (feuille du bas) non dessinée ; liste du bien sans résultat (aucun type compatible).
