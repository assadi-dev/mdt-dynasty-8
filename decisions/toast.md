# Toast (notifications éphémères)

**Statut** : installé et monté globalement, pas encore utilisé dans une page
**Date** : 2026-10-17
**Commit** : `6c84f90`

## Décision

Les notifications éphémères (confirmation d'une action, erreur non bloquante) passent par le
composant **Toast basé sur Base UI** (`@base-ui/react/toast`), dans `components/ui/toast.tsx`.

- `<Toaster />` est monté **une seule fois**, dans `components/providers.tsx`, à l'intérieur de
  `ThemeProvider`. Il est donc disponible dans toute l'app (catalogue et back-office).
- Un gestionnaire global `toast` (`createToastManager()`) est exporté : on peut notifier **depuis
  n'importe où**, y compris hors composant (handler, callback de mutation TanStack Query).

## Pourquoi

- Cohérent avec la stack : shadcn sur **Base UI**, pas Radix. Aucune dépendance de plus
  (`@base-ui/react` et `lucide-react` étaient déjà là).
- Les autres raisons du choix (alternatives comparées) : non consignées.

## Comment l'utiliser

```tsx
import { toast } from "@/lib/toaster"

toast.success({ title: "Compte bloqué", description: "Jusqu'au 24/10." })
```

**Toujours `@/lib/toaster`** (`success`, `error`, `warning`, `info`, `promise`) : c'est le point
d'entrée unique de l'app. On n'appelle ni Sonner, ni le gestionnaire de `components/ui/toast`
directement (`toast.add`), qui n'en est que l'implémentation.

- Types gérés avec icône : `success`, `info`, `warning`, `error`, `loading`. Sans type, pas d'icône.
- Un toast peut porter un bouton d'action (`ToastAction`) et se ferme par une croix, par balayage ou
  après le délai.
- Emplacement : en bas à droite à partir de `sm`, pleine largeur (marges de 16 px) sur mobile. Les
  toasts s'empilent et se déplient au survol.

## Superposition avec les fenêtres (23/10/2026)

Les toasts passent **au-dessus des fenêtres** : le conteneur (`ToastViewport`) est en `z-100`, les fenêtres,
alertes et listes (`Dialog`, `AlertDialog`, `Select`…) en `z-50`. Au même niveau (`z-50`), un toast d'erreur
affiché alors qu'une fenêtre était ouverte passait **dessous** : le portail de la fenêtre est ajouté après,
à l'ouverture, donc à niveau égal c'est elle qui gagne, et son fond (`bg-black/10`, `backdrop-blur-xs`)
floutait et grisait le toast. Un toast d'erreur apparaît justement quand un formulaire en fenêtre échoue (ajout
d'un employé refusé, email déjà utilisé) : il doit rester net. Vérifié dans un navigateur : avant, l'élément
au-dessus du toast était le fond de la fenêtre ; après, c'est le toast. Test : `components/ui/tests/
toast-stacking.test.tsx` (le conteneur reste au-dessus du fond et du contenu d'un `Dialog` et d'un
`AlertDialog`). Toute nouvelle couche modale doit rester **sous** `z-100`.

En développement seulement, le bouton flottant des devtools TanStack Query (en bas à droite, même coin que les
toasts) recouvre la croix de fermeture d'un toast ; sans lui la croix ferme le toast, fenêtre ouverte, sans
fermer la fenêtre. Rien à corriger : les devtools ne sont pas dans le build de production.

## Règles proposées (à valider)

Non encore tranchées avec l'utilisateur ; à confirmer avant de les imposer :

- **Toast** : résultat d'une action qui ne quitte pas la page (« Compte bloqué », « Rôle enregistré »)
  et erreur réseau non bloquante.
- **Alerte en ligne** (`ServerErrorAlert`, intégrée à `AnimatedForm`) : erreur d'un formulaire, qui
  doit rester visible à côté des champs.
- Pas de toast pour une information que l'utilisateur doit absolument lire : un toast disparaît.

## Où dans le code

- Composant : `components/ui/toast.tsx` (`Toaster`, `toast`, `useToastManager`, `ToastAction`…)
- Montage : `components/providers.tsx`

## Points ouverts

- `ToastClose` a `aria-label="Close toast"` en anglais, alors que toute l'UI est en français :
  à remplacer par « Fermer la notification ».
- Aucune page n'émet encore de toast ; les premiers usages prévus sont le retour des actions du
  back-office (Comptes, Rôles) et des actions groupées de l'[action bar](action-bar.md).
- Le style suit les tokens shadcn (`bg-popover`) ; à vérifier sous `.theme-lux` et sur le futur
  thème BO.
