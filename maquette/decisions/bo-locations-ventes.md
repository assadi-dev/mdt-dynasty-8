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
