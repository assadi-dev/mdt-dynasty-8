---
name: project-bo-employes
description: "BO Gestion de l'entreprise › Employés V4: same look as Comptes (list + detail panel) with HR actions (photo, fiche, secteurs, IBAN); frames I06FEl + 4 modals"
metadata:
  node_type: memory
  type: project
  originSessionId: 8254e343-9b55-4f0e-a81a-43aa821332ef
  modified: 2026-10-06T20:49:04.598Z
---

The user decided on 2026-10-06 that the "membres" page is **Employés**, filed under **Gestion de l'entreprise**, not Administration. It must have **the same look as Comptes**, with extra management actions.
The references were 3 screenshots of the old page:
- A green table: Nom Prénom / Grade / Secteurs / IBAN / Téléphone, with a ⋯ menu (Changer la photo, Modifier, Supprimer) and 15 rows per page.
- The edit modal: Nom, Prénom, Secteur (multi tags), Grade, Genre, Téléphone, IBAN.
- The photo modal: a dropzone that also accepts paste.

**The model I chose (not yet validated by the user):**
- An Employé is the HR record (identity, secteurs, IBAN, phone, photo). The Compte is its optional login (0..1).
- **Grade = the role** (since poste = rôle) and is the same value as in Comptes.
- 3 employees are "Sans compte" (Makua, Hunter Selina, Sexton Serena).
- "Ajouter un employé" has a "Créer aussi son compte" toggle, which needs `account:create`.
- Supprimer an employé lets you either archive the account too (default) or only block it.
- RBAC keys: `employee:read|create|update|update-photo|delete`. The catalog total is now 53; Manager has 37/53, Patron 53/53.

**Frames** (x 12520, h 835; sidebar Gestion de l'entreprise expanded: Employés, Comptabilité, Fournitures, Fourrière):
- `I06FEl` (y 39354): list + detail panel.
  - Toolbar: search, Tous/Avec compte/Sans compte filter, grade filter, sector filter, "Ajouter un employé".
  - Rows: photo avatar (from `./images/trombinoscope/*.png`, monogram if there is none), name + compte status, grade chip, secteurs (+n), IBAN mono, phone.
  - Detail panel for Weston Dominic: portrait header with "Changer la photo", Coordonnées (phone and IBAN with copy), Secteurs, Compte de connexion (link "Gérer dans Comptes"), "Modifier la fiche" / "Supprimer l'employé".
- `CcRex` (y 40289): Modifier la fiche. `n7GuEq` (y 41224): Changer la photo. Layout follows the user's inspiration (old cropper): a compact one-line dropzone on top, then a big **crop canvas** (556×340, black background, image letterboxed, area outside the 3:4 portrait crop box dimmed, rule-of-thirds lines, white corner handles, a vertical tool column on the left: annuler / pivoter / zoom + / zoom − / recentrer, a "Portrait 3:4" chip), then a hint line + "Retirer la photo". Modal 600 wide. `sbpwZ` (y 42159): Ajouter un employé (with the account block). `QasoQ` (y 43094): Supprimer (account option).

Names use the Nom Prénom order, as in the old page. The Comptes frames use Prénom Nom for some people; this inconsistency is not fixed yet.

Related: [[project-bo-comptes]], [[project-bo-rbac]], [[project-bo-trombinoscope]].
