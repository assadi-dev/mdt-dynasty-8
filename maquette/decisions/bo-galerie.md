---
name: project-bo-galerie
description: "BO \"Galerie\" frames Y69r3 + R28ZY (modal) in pencil-new.pen: order gallery categories (max 5) and properties per category (max 10); properties are added through a modal"
metadata:
  node_type: memory
  type: project
  originSessionId: c63f76ae-bc19-482a-9094-d9f01dff0dde
  modified: 2026-10-06T19:06:40.213Z
---

Built 2026-10-06 in `maquette/pencil-new.pen`. It is copied from [[project-bo-biens-exception]] `St06k`. Breadcrumb: Agence Immobilière › Catalogue › Galerie. It drives the V4 `WMevK` Gallery Section.
- `Y69r3` "BO Galerie V4" (x 12520 / y 24346): the page.
- `R28ZY` "BO Galerie V4 — Modale Ajouter des biens" (directly below it): the same page with the modal open (overlay `Rz8Jf`, modal `rTeZS`).

**User rules:** at most **5 categories** and at most **10 properties per category**. No section preview. **Properties are added in a modal**, not in an inline picker; this was the user's choice.

UX layout:
- Left, "Étape 1 · Catégories": a 3/5 progress bar. Each row has a grip, ↑/↓ buttons, an eye toggle and an "x / 10 biens" count. "Ajouter une catégorie" shows how many remain.
- Right, "Étape 2 · Catégorie 01": "Biens affichés 6/10", with the hint "Glissez ou utilisez ‹ › pour réordonner" on the left directly under it (user request); then with 10 slots (2×5). Each slot has a grip + position badge, a remove ×, and ‹ › to move it. The "Ajouter des biens" button and the highlighted next free slot both open the modal.
- The modal is multi-select: category select, search, a "Masquer les biens placés ailleurs" toggle, and a legend. Card states: already added (dimmed, "Ajouté", position shown), in another category ("Aussi en 0X" tag, still selectable), new selection (light gold, "Position 7"), free. The footer shows a capacity bar, "1 bien sélectionné · position 7 · 3 places restantes", Annuler and "Ajouter 1 bien".
- A publish bar at the bottom of the page.

**Decided by the user: a property CAN appear in several categories.** In the modal, those cards are fully selectable (not dimmed, name in cream). They only carry an info tag "Aussi en 0X". The legend reads "Aussi dans une autre catégorie" and the toggle reads "Masquer les biens placés ailleurs". Only properties already in the current category are dimmed with "✓ Ajouté", because they can't be added twice to the same category.
The page height (786) and the Body height are fixed because of fill_container children. Recompute both when the content changes.
