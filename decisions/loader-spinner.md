# Loader de chargement (`LoaderSpinner`)

**Statut** : en place, utilisé partout où l'app affiche un spinner
**Date** : 2026-10-19
**Code** : `components/shared/Icons/LoaderSpinner.tsx`

## Décision

Tout indicateur de chargement tournant est le composant `LoaderSpinner`, ajouté par l'utilisateur.
On n'utilise plus `Loader2Icon` de `lucide-react` ni `animate-spin` écrit à la main.

- C'est un SVG (anneau pâle + quart plein, `currentColor`) qui porte déjà `h-4 w-4 animate-spin`.
  Il accepte les props d'un `<svg>` ; `className` s'ajoute aux classes par défaut (`cn`).
- Import par défaut : `import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"`.
- La couleur suit le texte (`currentColor`) ; la taille vient de `className` (`size-5`, `size-8`…) ou, dans un
  bouton, de la règle de taille d'icône du bouton.

## Pourquoi

Un seul rendu pour tous les chargements (boutons d'envoi, « Charger plus », confirmations, toast), et un
seul endroit à changer si l'on veut le modifier. Les autres raisons : non consignées.

## Règles

- Dans un bouton : `{isPending && <LoaderSpinner />}` avant le libellé. Ne pas repasser `animate-spin`.
- Le composant n'a pas de `aria-hidden` : dans un bouton qui dit déjà « Enregistrement… » ou dans un
  toast, le passer (`<LoaderSpinner aria-hidden="true" />`) pour que le lecteur d'écran ne l'annonce pas.
- Un chargement qui doit être annoncé seul (pas de texte à côté) utilise `Spinner`
  (`components/ui/spinner.tsx`), qui ajoute `role="status"` et `aria-label`.
- Un indicateur de chargement qui ne tourne pas (squelette, barre de progression) n'est pas concerné.

## Où dans le code

Remplacé le 2026-10-19 (11 fichiers, `Loader2Icon` n'existe plus dans le dépôt) :

| Fichier | Usage |
|---|---|
| `components/shared/Inputs/animated-form.tsx` | bouton d'envoi des formulaires animés |
| `components/shared/Modals/confirm-modal-content.tsx` | bouton de confirmation d'une fenêtre |
| `components/ui/toast.tsx` | icône du toast `loading` |
| `components/ui/spinner.tsx` | `Spinner` shadcn, qui délègue à `LoaderSpinner` (même `data-slot`, `role`, `aria-label`) |
| `app/(private)/profil/components/` | mot de passe, e-mail, infos perso, sessions, suppression du compte, « Charger plus » du journal |
| `app/(private)/(gestions)/(agence)/clients/components/form/client-form.tsx` | bouton d'enregistrement |
| `app/(private)/(gestions)/(agence)/properties/components/form/property-action-bar.tsx` | bouton « Suivant / Enregistrer » |

## Points ouverts

- Le fichier est en PascalCase avec un export par défaut, alors que la convention demande du kebab-case
  (`loader-spinner.tsx`) : laissé tel que l'utilisateur l'a créé, à renommer si on veut s'y conformer.
- `components/ui/` importe ici un composant de `components/shared/` (`toast.tsx`, `spinner.tsx`) : jusque-là,
  `ui/` n'importait rien de `shared/`.
