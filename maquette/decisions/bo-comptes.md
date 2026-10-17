---
name: project-bo-comptes
description: "BO Administration › Comptes V4: list + detail panel (not the old green table) + 4 modals (bloquer, mot de passe, créer, supprimer) in pencil-new.pen"
metadata:
  node_type: memory
  type: project
  originSessionId: 8254e343-9b55-4f0e-a81a-43aa821332ef
  modified: 2026-10-06T20:38:46.462Z
---

Built 2026-10-06 in `maquette/pencil-new.pen` from a screenshot of the old page. That page was a green-header table with Identifiant / Role / Créé le and a "⋯" menu (Nouveau mot de passe, Modifier, Supprimer). **The user said not to reuse the old layout**; it served as a data reference only.

**User scope:** on this page you can create, delete and block an account, change its password and assign a role. The RBAC keys are `account:read|create|delete|block|reset-password|assign-role` (see [[project-bo-rbac]]).

**Decisions:** I applied my recommendations. The user didn't answer my 4 challenge questions, but had said "je suis tes recommandations" on the previous topic.
- **Bloquer** is the normal action. It needs a mandatory reason and a duration (24 h / 7 j / 30 j / indéfinie / date), auto-unblocks, and closes all sessions.
- **Supprimer** means archive + anonymise. Name, login, phone and password are erased. Sales, biens, clients and the audit log are kept and attributed to « Compte supprimé #000X ». Confirming requires typing the login, and the modal suggests "Bloquer" instead.
- **Mot de passe:** the admin never chooses it. A password is generated and shown once, and logging out the sessions is optional (on by default). **No "temporary password" system** (removed 2026-10-17): it is just a password, so the "MDP TEMPORAIRE" status chip is gone from the list and the fields are labelled « Mot de passe ». **No forced change at the next login** (removed 2026-10-17, not needed for this version): the toggle is gone from the reset modal `s4YOu` and the "il devra le changer à sa première connexion" hint from the create modal `cDgvC`.
- **Rôle:** the select only offers roles ranked below your own. The current user's row is tagged "VOUS" and its menu is disabled.
- **Not done:** pending-validation accounts (`accountValidationRedirect` exists in the code) and an `account:validate` action. Both still need the user's answer.

**Frames** (x 12520; shell copied from the RBAC frames; sidebar Administration › Comptes active; h 836):
- `XrvD4` (y 34674): **list + detail**.
  - Toolbar: search, Tous/Actifs/Bloqués/Archivés filter, "Tous les rôles", gold "Créer un compte".
  - List columns: Compte (avatar, name, login), Rôle chip, Statut chip, Connexion, ⋯.
  - Rows: Admin (VOUS), Lyons Romy Patron, Owen Carter, Bad Leon, Dominic Weston (selected), Spencer Dante (Bloqué · 12/10), Willy Callahan, Compte supprimé #0007 (archived).
  - The 360 px detail panel holds Rôle, Sécurité, Activité and a danger zone.
- `cz9ss` (y 35610): Bloquer modal. `s4YOu` (y 36546): Réinitialiser le mot de passe. `cDgvC` (y 37482): Créer un compte (prénom, nom, login + @dynasty8.us suffix, rôle, matricule auto D8-0013 locked, mot de passe généré). `r4lyKt` (y 38418): Supprimer (Effacé / Conservé columns, typed confirmation).
- Every modal footer shows its `account:*` key.

Related: [[project-bo-rbac]], [[project-bo-mon-profil]], [[project-bo-trombinoscope]].
