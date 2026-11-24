---
name: project-bo-rbac
description: "BO Administration › Rôles & permissions: RBAC rules decided with the user + CASCADE selector design (6 frames in pencil-new.pen; inline-pills version archived)"
metadata:
  node_type: memory
  type: project
  originSessionId: 8254e343-9b55-4f0e-a81a-43aa821332ef
  modified: 2026-10-06T20:35:21.930Z
---

## Rules decided by the user (2026-10-06, after a challenge round)
- **Poste and Rôle are ONE concept.** Separating them confused users, so don't propose a separate "poste" field again. The trombinoscope shows the role name.
- **Admin is the only system role and is above everything.** The last Admin can't be removed, by deletion or by demotion.
- **Patron is not a system role.** It is seeded by default. *(Superseded 24/11/2026: any role with `role:update` / `role:delete` manages roles ranked below its own, default roles included; only the Admin is never edited or deleted. A role is deleted only when it has no members left, no reassignment step.)*
- **The action catalog comes from code.** Nobody creates actions in the UI.
- **Roles are ranked.** A member who holds "Gérer les rôles" only manages roles and members ranked below their own, and only grants rights they hold. The rank also sorts the trombinoscope.
- **One role per member.**
- **No ownership scope.** All data is shared: an allowed action applies to every record. The user first picked a "Les siennes / Toutes" scope, then retracted it.
- **Stats** are the exception. A member sees only their own stats, unless they hold `dashboard:read-team-stats`.
- **Each page has its own list of actions**, stored in the DB as `resource:action`, e.g. `transaction:create`. Checking any action auto-checks `:read`.

## Chosen UI: cascade selector + summary (user: "je suis tes recommandations")
**Why:** the user said that with more than ~10 actions per page, inline pills become unreadable. The cascade scales, and the read-only **"Récapitulatif du rôle"** under the trigger keeps the overview that a cascade hides. Its cross-page search, e.g. "supprimer" gives every `*:delete`, handles RP rule changes in one move.
**How to apply:** the cascade is the editing tool, and the summary is mandatory. Don't go back to inline pills.

Frames at x 12520. The shell is copied from `Y69r3`. Administration is expanded in the sidebar (Membres / **Rôles & permissions** / Journal d'audit, the last one added by me). Left: a ranked roles panel; Admin has a SYSTÈME badge, Patron a PAR DÉFAUT badge, both locked. Page height 1070.
- `tKGJU` (y 31164): the Manager role, cascade **level 2** (Locations - Ventes actions, back ‹, `transaction:x` keys, pending "Supprimer retiré").
- `HJ6gZ` (y 32334): **level 1**, pages grouped by section, x/t state pills, scroll fade.
- `W77BxV` (y 33504): **cross-page search** "supprimer" → 7 results, "Tout cocher (7)".
- **Updated 24/10/2026 (user request), `tKGJU` + `W77BxV`**: checkbox **far left** of every action row, **no icon** on the actions, and on level 2 a **« Contrôle total »** row (key `transaction:*`, first row, unchecked here) that **replaces « Tout cocher »** (and the page key under the title is gone: the key now sits under « Contrôle total »). Checking it sends the wildcard `transaction:*` and the page's other rows become checked + « Inclus ». The cross-page search keeps « Tout cocher (n) » (wildcards are not search results). `HJ6gZ` (level 1) is unchanged. Rules: `decisions/rbac.md`, « Contrôle total ».
- `Y4iBl` (y 27359): the Patron (Lyons Romy) viewing the Patron role **read-only**: lock banner, "Dupliquer ce rôle", trigger locked, summary 47/47.
- `zPHTN` (y 28682): the **Créer un rôle** modal (name, from zero or copy a role, rank).
- `YylCe` (y 29923): the Admin-only **delete** modal, with mandatory reassignment of the members.
- `T0x22a` was moved to x 14060 / y 26118 as "[Archive] … Liste en ligne (abandonnée)". It is the old inline-pills matrix.

**The page is "Comptes", not "Membres"** (user correction). In that page you can create, delete and block a user account, change its password and assign a role. The catalog is `account:read|create|delete|block|reset-password|assign-role` (6). Total catalog 53 after adding Employés (`employee:*`, 5 actions, in Gestion de l'entreprise; see [[project-bo-employes]]). Admin sub-menu: Comptes / Rôles & permissions / Journal d'audit. The "Membres" tab inside the role editor still means the members holding that role.
The user wants the Comptes page redesigned **without reusing the old page's layout**. They meant to attach a screenshot of the old page, but it was missing (the same cascade image was sent twice).

The catalog keys shown are my proposal, not yet validated: dashboard, property, featured-property, gallery, transaction, client, availability, team, accounting, supply, impound, member, role. The actions of Comptabilité, Fournitures and Fourrière are guesses.

Related: [[project-bo-trombinoscope]], [[project-bo-mon-profil]], [[project-bo-galerie]].
