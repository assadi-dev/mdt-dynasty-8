---
name: project-bo-mon-profil
description: "BO \"Mon profil\" V4 in pencil-new.pen: 3 tab frames (xf57M Informations personnelles, nHywM Sécurité, br0sr Mes activités) where the logged-in user edits personal data, email and password"
metadata:
  node_type: memory
  type: project
  originSessionId: d9803960-7824-4287-b672-55140e849d0a
  modified: 2026-10-06T19:11:40.739Z
---

Built 2026-10-06 in `maquette/pencil-new.pen`. The shell (sidebar + topbar) is copied from `cM896` "BO Client Détail V4". Breadcrumb: Compte › Mon profil. In the sidebar the **User Card** is highlighted (accent-soft + gold stroke), not a menu item.

**User request:** a profile page where the user updates their personal data, email and password. The layout follows the user's inspiration image `maquette/inspirations/profile/…webp` (profile column on the left, content on the right). The user then asked for **a "Mes activités" tab, with the whole page organised in tabs**.

There is one frame per active tab, stacked at x 12520 under the "Ajouter un bien" screens:
- `xf57M` (y 15927), tab "Informations personnelles": Prénom, Nom, Date de naissance, Téléphone. **Poste and Matricule are locked** (lock icon + "Modifiable uniquement par un administrateur"). Buttons: Annuler / Enregistrer.
- `nHywM` (y 17227), tab "Sécurité": an email card (current address "Vérifiée", new address, current password, info strip about the confirmation link) and a password card (current, new with a 4-bar strength meter, confirmation, a 2×2 rules checklist). They sit side by side in "Security Row", which has a fixed height of 520.
- `br0sr` (y 18527), tab "Mes activités" (count badge 24): a "Journal d'activité" header with a period select; 4 KPI tiles (ventes, locations, biens ajoutés, clients suivis, each with a delta vs last month); a journal card with filter chips (Tout/Ventes/Locations/Biens/Clients/Compte) + search, items grouped by day, and a "Charger plus" footer. Business actions get a gold icon box, account actions get a neutral one.
- On all 3 frames the left column is the same: the profile card (gold gradient banner, avatar + camera button, role badge, email/téléphone/matricule/dernière connexion tiles, Se déconnecter) and the "Sécurité du compte" card (2/3 meter, "mot de passe à renouveler" alert).

Design choices I made; the user has not contested them:
- **3 tabs** instead of 2 ("Mon profil" + "Mes activités"). I offered to merge, with no answer yet.
- **Only one solid gold button per page.** The email and password submit buttons are gold-outlined.
- **No "supprimer le compte"** action, because on the BO that is an admin's job. I can add it if the user asks.
- The tab style comes from `cM896` Tabs (accent-soft pill for the active tab), with icons added and a bottom hairline.

Layout gotcha: the screen height is fixed (sidebar uses fill_container, so fit_content is circular). After any content change, recompute it from the height of the "Main" frame. The `problems` check right after an Insert reports false "clipped" warnings, so re-run it in a separate execute.
Related: [[reference-pencil-reconnect]], [[project-bo-trombinoscope]].

## Implémentation (17/10/2026)

Page `/profil` faite : voir `decisions/profil.md` pour les écarts avec cette maquette (carte
« Sécurité du compte » absente, pas de bouton photo, email modifiable directement avec le
mot de passe actuel, jauge de mot de passe indicative, IBAN à la place du matricule, « Poste » renommé « Grade »).
