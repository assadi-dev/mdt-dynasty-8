---
name: project-bo-trombinoscope
description: "BO Trombinoscope V4 frame RD7HS in pencil-new.pen (portrait cards) + Pencil AI-image generation gotcha (one at a time, rename generated.png)"
metadata:
  node_type: memory
  type: project
  originSessionId: 67c2476c-6912-421a-96a5-ee95eb2266f8
  modified: 2026-10-06T19:15:57.607Z
---

Built 2026-10-06 in `maquette/pencil-new.pen` from a screenshot of the old page (`/tableau-de-board/trombinoscope`). The user asked to **modernize the card**. The old card was a grey silhouette or photo, with a separate name/role/phone box under it.

**Frame:** `RD7HS` "BO Trombinoscope V4", at x 12520 / y 22300 (under the Locations - Ventes frames).
- The shell is copied from "BO Clients V4 - Cards" (`ntHuv`). In the sidebar, "Trombinoscope" is the active item.
- Breadcrumb "Tableau de bord › Trombinoscope". Subtitle: "L'équipe de l'agence en un coup d'œil".
- Toolbar: search "Rechercher un membre (nom, téléphone)..." and a "10 membres" count pill. The old "Précédent" button was dropped in favour of the breadcrumb.
- Pagination is kept from the old page: 15 per page, "Page 1 sur 1".

**Card decisions:**
- Cards fill the photo edge to edge, in portrait format (5 per row, 300 px high, radius 18). They are not a photo above an info box.
- A bottom dark gradient sits over the photo. The name is set in white semibold on it, with the phone in a pill chip (gold phone icon).
- The role chip sits top-left with a blurred glass background and a briefcase icon.
- **No photo** (Carter Owen, Makua Gadalero, Celia Admin): a gold initials monogram plus "Photo non renseignée" replaces the grey silhouette.
- **Hover state**, shown on Bad Leon: gold stroke and glow. The phone chip becomes a solid gold "Appeler 555-1979" button, with a copy button and a "…" menu.
- **Lyons Romy is the boss** (the user said so): role "Patron", shown as a solid gold chip with a crown icon. The card stroke is $bo-border-warm. Everyone else is "Employée", as on the old page. She stays in row 2. I offered to move her first, with no answer yet.

**Data caveats:**
- The portraits are AI-generated stand-ins in a game-render style, in `maquette/images/trombinoscope/*.png`. Replace them with the real photos.
- The phones on row 2 (Makua, Hunter, Lyons, Sexton, Celia) are invented, because the old screenshot cut them off.
- Role filters were not added, because the real role list is unknown.

**Pencil gotcha:** `Generate("ai")` writes every result to the same `generated.png`, in whichever folder it used last, so parallel generations collide and fail silently. Run one at a time, rename the file, and point the fill at the new name. Prompts that mention "GTA" or "Grand Theft Auto" fail silently. Use "realistic 3D video game character render" instead.

Related: [[project-bo-locations-ventes]], [[project-bo-mon-profil]].
