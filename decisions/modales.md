# Fenêtres (modals)

En place, appliquée à `clients` · 17/10/2026 · `components/shared/Modals/`, `hooks/use-modal-controller.ts`, `hooks/use-modal-lock.ts`

## Décision

- **Une seule fenêtre pour toute l'application.** `ModalProvider` rend l'unique `Dialog` (Base UI,
  via `components/ui/dialog.tsx`) et le contenu s'ouvre par `useModalController().open({
  components: <Contenu /> })`. Les pages ne portent plus d'état « ouverte / fermée » ni de
  `Dialog` / `AlertDialog` à elles.
- **Le contenu est un élément React créé à l'ouverture** : il garde l'instantané de ses props
  (la liste des clients à supprimer ne change pas sous les yeux de l'utilisateur). Pas de
  `payload` à part.
- **Deux briques de contenu**, communes à toutes les pages :
  - `FormModalContent` : titre, description, croix de fermeture, puis le formulaire de la page ;
  - `ConfirmModalContent` : titre, description, `children` (liste des éléments visés), boutons
    Annuler / Confirmer, `tone="destructive"` (bouton rouge, icône d'alerte).
  Elles partagent `ModalHeader`.
- **Icône facultative à gauche du titre** : `icon` (un composant `lucide-react`) sur
  `FormModalContent` et `ConfirmModalContent`, placée dans le titre, sur sa ligne ; décorative
  (`aria-hidden`), le nom accessible reste le titre. Or par défaut, rouge avec `tone="destructive"`
  (qui prend un triangle d'alerte si aucune icône n'est donnée).
- **En-tête libre** : `CustomFormModalContent` fait ce que fait `FormModalContent` (croix,
  formulaire) mais reçoit un `header` quelconque, qui doit porter un `DialogTitle` (il nomme la
  fenêtre) ; `FormModalContent` l'utilise avec `ModalHeader`. Deux en-têtes « média » prêts, qui
  partagent `ModalMediaHeader` (visuel de 48 px à gauche, puis titre et description) :
  - `AvatarModalHeader` : l'avatar (`components/ui/avatar.tsx`, shadcn base-nova) montre la photo
    `src` ; sans `src`, pendant son chargement ou s'il échoue, les initiales de `fullName`
    (`showUserInitials`, `lib/user-session.ts`) la remplacent. `initials` (facultatif) les
    remplace quand la fiche sait mieux les composer. L'avatar est nommé par `fullName`
    (`role="img"`) ;
  - `IconModalHeader` : une icône dans un médaillon rond (or, ou rouge avec `tone="destructive"`),
    même emprise que l'avatar. Pour une icône sur la ligne du titre, `icon` de `FormModalContent`
    suffit.
- **Clients** (`ClientFormModal`, `CustomFormModalContent`) : l'ajout porte un `IconModalHeader`
  (`UserPlusIcon`), la modification un `AvatarModalHeader`. Un client n'a pas de photo : l'avatar
  montre ses initiales, passées en `initials` (`toInitials` : première lettre du prénom et du nom),
  pour qu'elles soient celles de sa carte. Sans cela, « Joseph Merlin » + « Gates » aurait donné
  `JM` dans l'en-tête et `JG` sur la carte (`showUserInitials` lit les deux premiers mots).
- **Réglages de `open()`** : `size` (`sm` / `md` / `lg`), `role: "alertdialog"`,
  `disablePointerDismissal`, `contentClassName`. Un formulaire s'ouvre en `lg` avec
  `disablePointerDismissal` ; une suppression en `md` avec `role: "alertdialog"` (ce rôle
  désactive aussi la fermeture par un clic à côté, comme `AlertDialog`).
- **Verrou pendant un envoi** : `useModalLock(isPending)` ; Échap et le clic à côté ne ferment
  plus la fenêtre tant que la requête court. Le formulaire client et `ConfirmModalContent` l'appellent.
- **Fermeture** : à la réussite seulement (`onSuccess` → `close()`). Un échec laisse la fenêtre
  ouverte avec la saisie ; le toast d'erreur vient du hook de mutation. Un changement de route
  ferme la fenêtre ouverte.
- **Aspect** : la fenêtre porte `theme-lux` (elle est rendue dans un portail, hors du shell), un
  anneau `lux-cream/12`, `p-6`, et reprend le rendu validé des fenêtres de Clients.

## Pourquoi

Le composant réutilisable développé à part (`ModalProvider`, `ModalContext`, `ConfirmModalContent`,
`useModalController`) a été analysé avant d'être appliqué à Clients. Constats corrigés :

- **Jamais monté** : sans `ModalProvider` dans l'arbre, `open()` appelait le `setState` par défaut
  (une fonction vide) et ne faisait rien, sans erreur. Le contexte est maintenant `null` hors du
  provider et le hook lève.
- **Ne compilait pas** : `ConfirmModalContent` importait `@/lib/report-error-client`, qui n'existe
  pas dans ce projet ; le hook `useModalController` n'était pas versionné alors que le commit
  `67306c3` l'importait.
- **Deux chemins de fermeture** : `close()` vidait le contenu après un `setTimeout` de 1 s, jamais
  annulé (une fenêtre rouverte dans la seconde voyait son contenu effacé), alors que la croix et
  Échap le vidaient aussitôt (la fenêtre se vidait pendant sa disparition). Le contenu part maintenant dans
  `onOpenChangeComplete(false)` de Base UI, après l'animation, et seulement si la fenêtre est
  restée fermée.
- **Styles d'un autre projet** : `text-primary-700`, `text-ink-700`, `font-display` n'existent pas
  ici ; le contenu est passé aux primitives `lux`.
- **Défauts de `ConfirmModalContent`** : `isLoading || isPending && <Spinner />` (priorité des
  opérateurs : pas de spinner pendant `isLoading`), fermeture dans un `finally` (la fenêtre se
  fermait aussi sur un échec, contre la règle « jamais sur un échec »), et des `messages`
  qui doublaient les toasts déjà émis par les hooks de mutation (règle : le toast part du hook).
- **Contexte** : valeur recréée à chaque rendu (tous les consommateurs se rendaient de nouveau),
  `open` / `close` instables, `payload: unknown` inutilisé, et toute l'application enveloppée dans
  le `Dialog.Root`. Désormais : valeur mémoïsée, actions stables, `Dialog` frère des enfants.
- **Largeur** : `DialogContent` impose `sm:max-w-sm`, trop étroit pour un formulaire : d'où `size`.

## Règles

- Ouvrir une fenêtre = `open({ components })`. Pas de `Dialog` local dans une page.
- Le contenu d'une page vit dans `components/modal/<nom>-modal.tsx` (`<Nom>Modal`) et compose
  `FormModalContent` ou `ConfirmModalContent`. Un formulaire reste dans `form/` : la modale
  l'importe.
- `onConfirm` reçoit `mutateAsync` : la promesse lève en cas d'échec, la fenêtre reste ouverte,
  l'erreur est déjà notifiée.
- Textes : `constants/<entité>.ts` ; fermer / annuler / attente : `constants/modal.ts`.

## Où dans le code

- `components/shared/Modals/` : `modal-context.tsx`, `modal-provider.tsx`, `modal-header.tsx`,
  `modal-media-header.tsx`, `avatar-modal-header.tsx`, `icon-modal-header.tsx`,
  `custom-form-modal-content.tsx`, `form-modal-content.tsx`, `confirm-modal-content.tsx`,
  `tests/modals.test.tsx`.
- `hooks/use-modal-controller.ts`, `hooks/use-modal-lock.ts`, `constants/modal.ts`.
- `components/providers.tsx` : monte `ModalProvider` sous `QueryClientProvider` et nuqs.
- Clients : `app/(private)/(gestions)/(agence)/clients/components/modal/client-form-modal.tsx`,
  `delete-clients-modal.tsx` ; la page les ouvre dans `clients-page-client.tsx`.
- Règles : `.claude/rules/convention-code.md` (section « Fenêtres (modals) »).

## Feuille du bas (mobile)

Depuis le 24/10/2026, une fenêtre peut se poser en bas de l'écran sous `sm` (maquette `z2ewXv`, page Marges et taxes) :
`contentClassName: cn("sm:max-w-[560px]", MOBILE_SHEET_CLASS)` et `<SheetGrabber />` en tête du contenu
(`components/shared/Modals/mobile-sheet.tsx`). C'est de la mise en forme : le `ModalProvider` ne change pas, et dès `sm` la fenêtre
reste centrée. Elle monte du bas (`slide-in-from-bottom`), ne dépasse pas 92 % de la hauteur et défile au-delà.

## Points ouverts

- **Une seule fenêtre à la fois** : ouvrir une confirmation par-dessus un formulaire remplace le
  formulaire. À reprendre (pile de fenêtres) si un cas l'exige.
- **Échap dans une confirmation vide aussi la sélection** : l'`ActionBar` écoute Échap sur tout le
  document. Constaté avec l'ancien `AlertDialog` aussi, pas introduit ici ; à corriger dans
  `SelectionActionBar` (ignorer Échap quand une fenêtre est ouverte).
- **`messages` retiré de `ConfirmModalContent`** : à remettre si une action sans hook de mutation
  a besoin d'un toast de réussite ou d'échec.
- **Autres pages** : à migrer sur ce modèle quand elles seront faites (aucune autre fenêtre n'existe
  encore dans le projet).
