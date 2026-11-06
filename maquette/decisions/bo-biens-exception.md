---
name: project-bo-biens-exception
description: "BO \"Biens d'exception\" picker frame St06k in pencil-new.pen: selects the 5 properties shown in the V4 Premium \"Nos Biens d'Exception\" section, with a live preview column"
metadata:
  node_type: memory
  type: project
  originSessionId: c63f76ae-bc19-482a-9094-d9f01dff0dde
  modified: 2026-10-06T18:29:33.423Z
---

Built 2026-10-06 in `maquette/pencil-new.pen`: frame `St06k` "BO Biens d'exception V4" at x 12520 / y 23291 (below [[project-bo-trombinoscope]] `RD7HS`, whose shell it copies). The sidebar marks "Agence Immobilière" as the active item. Breadcrumb: Agence Immobilière › Catalogue › Biens d'exception (user-specified).

- Left column: a "Toutes catégories" select, a search field, a "15 biens" pill, a "Sélection 5/5" progress bar, and a 4-column grid of cards (image + name only, as the user asked). Selected cards get a gold stroke, an order badge and a check.
- Right column, 440 wide: "Aperçu de la section", a scaled copy of the V4 `M7QSV4` mosaic (slot 1 is the hero card, slots 2–5 are the grid), the "Ordre d'affichage" list (drag handles), and the Réinitialiser / Publier buttons.

**Why:** the section on the site shows exactly 5 properties. The order is: 1 = big hero card, 2–3 = left column, 4–5 = right column.

**How to apply:** the property names and images come from the Properties V4 catalog (`cD4Ck`, 15 properties). The page height is fixed at 955 because the sidebar uses fill_container, so a fit_content height would be circular.

## Changements décidés le 06/11/2026 (priment sur la trame)

- **Bouton « Réinitialiser » retiré** : seul « Publier » reste. **À retirer aussi de `St06k`** : pas encore fait, Pencil était injoignable.
- **Le glisser-déposer se fait dans la liste « Ordre d'affichage »** ; l'aperçu de la mosaïque est en lecture seule.
- **Filtre par type** ajouté à côté de « Toutes catégories » et de la recherche ; ces deux listes ne montrent que les catégories et les types visibles.
- **Un bien sans photo** est grisé et non sélectionnable.

Détail et règles du serveur : `decisions/biens-d-exception.md`.
