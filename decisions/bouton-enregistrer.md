# Bouton « Enregistrer » (éditeur de bien, en modification)

Brique partagée · 18/11/2026 · `components/shared/SaveButton/`, `constants/save-button.ts`,
`components/form/property-form.tsx` (page `properties/`)

## Décision

- **Un bouton « Enregistrer » en tête de l'éditeur, à droite de « Supprimer »** (demandé le 18/11/2026), **en modification
  seulement** : l'ajout se termine par « Publier le bien ». Il enregistre depuis **n'importe quelle étape**, sans passer par la
  dernière. « Supprimer » (qui était dans la page) rejoint la même rangée par la prop `toolbar` de `PropertyForm`.
- **Un composant unique et réutilisable, `SaveButton`** : le bouton, son loader (`LoaderSpinner`), le libellé d'attente
  (« Enregistrement… »), et **l'attente de 1,5 s avant l'appel à l'API** (`SAVE_DELAY_MS`, prop `delay`). Il ne sait rien de ce
  qu'il enregistre : l'appelant lui donne `onSave`, éventuellement `validate`, et `isPending` (sa mutation en cours).
  - **La validation passe avant l'attente** (`validate`, qui rend `false` pour refuser) : une saisie invalide ne fait pas
    patienter 1,5 s pour afficher ses erreurs.
  - Le loader tient sans trou de l'attente à la fin de la mutation (`isPending`).
  - Le bouton est inactif pendant l'attente et l'envoi (pas de double envoi) ; `onWaitingChange` laisse l'appelant verrouiller
    ses propres boutons.
  - **Quitter la page pendant l'attente annule l'enregistrement** (`AbortController`, `wait(ms, signal)`) : rien n'est encore
    parti, on ne modifie pas un bien après que l'agent a quitté la page.
- **Toasts** : ils viennent de la mutation (`usePropertyMutation().update`), comme pour l'enregistrement final — « Bien mis à
  jour. » à la réussite, « Impossible de mettre à jour le bien. » (et la raison d'un refus 4xx) à l'échec. S'y ajoute un toast
  pour un formulaire incomplet (`PROPERTY.saveBlocked`) : « Enregistrement impossible. Complétez les champs signalés, puis
  réessayez. », avec retour à la première étape en erreur et la secousse du rappel, comme « Continuer ».
- **Sans redirection** (demandé le 18/11/2026) : seul ce bouton laisse sur la page ; l'enregistrement final de la barre d'action,
  lui, ramène toujours à la liste (`onSuccess`). Pour pouvoir rester, `save(values, { stay: true })` (`use-property-form.ts`)
  met le bien rendu par l'API dans le cache (`PROPERTIES.detail`) et **recale le formulaire dessus** (`form.reset`) : les
  photos locales deviennent celles du bien (sans cela, le prochain enregistrement les prendrait encore pour nouvelles et
  rouvrirait la fenêtre d'attente), et le texte reprend la forme que le serveur lui a donnée (Markdown normalisé). On peut
  enregistrer autant de fois qu'on veut.
- **Pendant l'attente, la barre d'action est verrouillée sans changer de libellé** (`locked` de `PropertyActionBar`) : ses
  boutons sont inactifs, mais « Continuer » ne se met pas à dire « Enregistrement… » (ce n'est pas lui qui enregistre).
  Pendant la requête elle-même, le bouton final dit « Enregistrement… » aussi (`isPending`, comme avant).
- **Aspect : tonal, pas plein** (fond or à 12 %, bordure or à 40 %, texte or) : la règle du back-office est un seul bouton or
  plein par page, et « Continuer » / « Enregistrer » de la barre d'action l'est déjà.

## À savoir

- **Édition seulement, comme « Supprimer »** : `PropertyForm` ne l'affiche que si un bien existe (`property`), la rangée avec
  lui ; l'ajout n'a ni l'un ni l'autre. La page de modification redirige déjà vers la liste sans le droit de modifier.
- Deux boutons portent maintenant le nom « Enregistrer » à la dernière étape en modification (celui du haut, `type="button"`,
  et celui de la barre d'action, `type="submit"`) : les tests désignent le second par son type.
- L'attente de 1,5 s est voulue (retour visuel avant l'envoi) ; elle ne s'applique qu'à ce bouton, pas à l'enregistrement final
  de la barre d'action.
- Les photos locales (nouvelles) ouvrent la fenêtre d'attente (`SavingPropertyModal`) **après** les 1,5 s, comme à
  l'enregistrement final.
- Recette dans Chrome sur `/dashboard/properties/editor/[id]` **sans toucher aux données** (la requête `PATCH` est interceptée) :
  appel API ~1,5 s après le clic, toast de réussite, **page inchangée après l'enregistrement et second enregistrement possible**,
  toast d'erreur sur un 500, formulaire invalide sans attente ni appel, mobile sans défilement horizontal ; page d'ajout sans
  « Enregistrer » ni « Supprimer ».
