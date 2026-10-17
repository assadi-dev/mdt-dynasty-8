# Création du premier Admin

**Statut** : en place
**Date** : 2026-10-16 (page et gardes), 2026-10-17 (suppression du changement de mot de passe forcé)
**Commits** : `6afb4a5`, `670f9db`, `96e6055`, `42f03f2`, `34ecd33`

## Décision

À l'installation, la base n'a aucun compte. Le **premier Admin** se crée de deux façons :

1. **Page `/creer-admin`** : accessible **uniquement tant qu'aucun compte de rôle `system`
   n'existe**. Dès qu'il y en a un, retour à `/connexion`.
2. **Seed** : `SEED_ADMIN_EMAIL=… pnpm db:seed`. Sans `SEED_ADMIN_PASSWORD`, un mot de passe est
   généré et affiché **une seule fois**. Le seed est idempotent et refuse s'il existe déjà un Admin.

Après la création par la page, l'Admin est **connecté aussitôt** et envoyé vers `/dashboard`. Si la
session ne s'ouvre pas, repli sur `/connexion` (le compte existe).

Décisions liées :

- **Email libre** : seul le format est validé (plus de contrainte `@dynasty8.us`), forcé en
  minuscules à la saisie. `prenom.nom@dynasty8.us` reste la convention des comptes employés, pas une
  contrainte.
- **Mot de passe** : 8 caractères minimum, saisie libre, aucune règle de composition, jamais
  « nettoyée » (pas de `trim`). Source unique : `lib/password-policy.ts`, lue par Better Auth, le DTO
  et les formulaires.
- **Aucun changement de mot de passe forcé** : un mot de passe reste valable tant que son titulaire
  ne le change pas. Règle supprimée le 2026-10-17 (fonctionnalité inutile pour cette version).
- **Pas de système de « mot de passe temporaire »** (décidé le 2026-10-17) : il n'y a qu'un mot de
  passe, sans statut ni libellé « temporaire ». La maquette est alignée : le chip « MDP TEMPORAIRE »
  de la liste des comptes, le switch de changement obligatoire et les libellés « Mot de passe
  temporaire » ont été retirés (voir `maquette/decisions/bo-comptes.md`).
- `/connexion` renvoie vers `/dashboard` quand une session valide existe déjà (`isAlreadyLogged`).

## Pourquoi

- **La connexion se fait côté navigateur**, pas dans la server action : poser le cookie de session
  dans l'action re-rend la page courante, et le layout `(setup)` renverrait vers `/connexion`
  (un Admin existe désormais) avant la redirection voulue.
- **`(setup)` vit hors de `(public)`** : le layout de `(public)` fait l'inverse (renvoie vers
  `/creer-admin` s'il n'y a pas d'Admin). Les deux groupes se renverraient la balle en boucle.
- Les gardes appellent `connection()` : sans lui, un layout qui ne lit ni `headers()` ni `cookies()`
  est prérendu à la compilation et la réponse de la base resterait figée.
- La règle « l'admin ne choisit jamais le mot de passe » vise les comptes qu'il crée pour les autres.
  Ici la personne choisit son propre mot de passe (avec confirmation), il n'y a personne d'autre.

## Règles

- **La garde ne remplace pas le contrôle métier** (défense en profondeur) :
  `AccountsServicesImpl.bootstrapAdmin` refuse (`Conflict`) s'il existe déjà un Admin, quelle que
  soit la page d'où vient l'appel. La server action est appelable sans session, donc elle revalide
  tout.
- Ne pas poser `redirectIfNoAdminAccount` sur un layout qui couvre `ROUTES.createAdmin` : la
  redirection boucle.
- Un layout ne se rend pas à chaque navigation côté client : le contrôle joue au chargement de la
  page, pas à chaque changement de lien interne.
- `confirmPassword` ne part pas au serveur : il sert seulement à éviter une faute de frappe.

## Où dans le code

- Page : `app/(setup)/creer-admin/` (formulaire, hook, server action `create-admin-action.ts`,
  orchestration `create-admin.ts`) et `app/(setup)/layout.tsx`
- Gardes : `lib/redirection.ts` (`redirectIfNoAdminAccount`, `redirectIfAdminAccountExists`,
  `isAlreadyLogged`) ; routes dans `lib/routes.ts`
- Service : `features/accounts/services.ts` (`hasAdminAccount`, `bootstrapAdmin`)
- Seed : `database/drizzle/seed.ts` (rôles Admin et Patron, puis Admin si `SEED_ADMIN_EMAIL`)
- Politique de mot de passe : `lib/password-policy.ts`

## Tests

Schémas, server action, formulaire, orchestration création + connexion, gardes, routes, e2e. Les e2e
dépendent de l'état de la base : `tests/helpers/admin-state.ts` saute ce qui ne s'applique pas. Le
parcours réel (`creer-admin-flow.e2e.ts`) crée un vrai Admin : il ne tourne qu'avec
`E2E_CREATE_FIRST_ADMIN=1` sur une base jetable.

## Points ouverts

- Pas encore de page de changement de mot de passe (le titulaire ne peut pas encore changer son mot
  de passe depuis l'interface).
- **Code et docs encore au vocabulaire « temporaire »** : `temporaryPasswordFactory` et le champ
  `temporaryPassword` de `bootstrapAdmin` (`features/accounts/`), le seed, `CLAUDE.md` et
  `README.md`. À aligner une fois tranché qui définit le mot de passe d'un compte créé par un admin
  (généré et affiché une fois, comme dans la maquette, ou choisi).
- `.env` a été versionné par le passé : ses secrets sont dans l'historique git et doivent être
  changés si le dépôt a été poussé.
