"use client"

import { useMemo } from "react"

import type { Decorator } from "@/features/decorators/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { ChangeDecoratorPhotoModal } from "../components/modal/change-decorator-photo-modal"
import { DecoratorFormModal } from "../components/modal/decorator-form-modal"
import { decoratorWorksWindow } from "../components/modal/decorator-works-modal"
import type { DecoratorAbilities } from "../types/decorator"
import { useDeleteDecoratorsModal } from "./use-delete-decorators-modal"

// La fenêtre « Changer la photo » fait 600 px (maquette `decorateurs-formulaire.html`), un peu plus que `lg`, et
// défile sur un écran court.
export const DECORATOR_PHOTO_MODAL = {
  size: "lg",
  contentClassName:
    "sm:max-w-[600px] max-h-[calc(100dvh-2rem)] overflow-y-auto",
  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue.
  disablePointerDismissal: true,
} as const

// La fenêtre du formulaire : même largeur, **hauteur fixe** (la même à chaque étape), et centrée **sans
// translation** — le glisser-déposer des réalisations (Swapy) la compte à chaque échange, et la vignette tirée
// partait hors de l'écran.
export const DECORATOR_FORM_MODAL = {
  size: "lg",
  contentClassName:
    "inset-0 m-auto flex h-[min(640px,calc(100dvh-2rem))] translate-x-0 translate-y-0 flex-col overflow-hidden sm:max-w-[600px]",
  disablePointerDismissal: true,
} as const

// Les actions du menu « ⋮ » d'une ligne et du panneau de détail, et `showWorks`, le bouton de la colonne
// « Réalisations ». `addWorks` ouvre la même fenêtre directement sur l'ajout. `create` ouvre la fenêtre d'ajout, `edit` la
// fenêtre « Modifier la fiche » (la même, préremplie), `changePhoto` la fenêtre « Changer la photo » (aussi appelée
// par la pastille du portrait du panneau, qui n'a plus de pied « Modifier » / « Supprimer ») et `remove` la
// confirmation de suppression, la même que celle de l'action groupée de la sélection. Mêmes noms que les actions groupées de
// `use-decorators-selection-actions.tsx`, qui reçoivent une liste là où celles-ci reçoivent un décorateur.
export function useDecoratorRowActions({
  abilities,
  onRemoved,
}: {
  abilities: DecoratorAbilities
  // La ligne vient d'être supprimée : la page la retire de la sélection (référence stable).
  onRemoved?: (id: string) => void
}) {
  const { open } = useModalController()
  const requestDelete = useDeleteDecoratorsModal()
  const { canUpdate, canUpdatePhoto, canUpdateWorks } = abilities

  return useMemo(() => {
    const formAbilities = { canUpdate, canUpdatePhoto, canUpdateWorks }
    return {
      showWorks: (decorator: Decorator) =>
        open(decoratorWorksWindow(decorator, { canUpdate: canUpdateWorks })),
      addWorks: (decorator: Decorator) =>
        open(
          decoratorWorksWindow(decorator, {
            canUpdate: canUpdateWorks,
            view: "manage",
          })
        ),
      create: () =>
        open({
          components: <DecoratorFormModal abilities={formAbilities} />,
          ...DECORATOR_FORM_MODAL,
        }),
      edit: (decorator: Decorator) =>
        open({
          components: (
            <DecoratorFormModal
              decorator={decorator}
              abilities={formAbilities}
            />
          ),
          ...DECORATOR_FORM_MODAL,
        }),
      changePhoto: (decorator: Decorator) =>
        open({
          components: <ChangeDecoratorPhotoModal decorator={decorator} />,
          ...DECORATOR_PHOTO_MODAL,
        }),
      remove: (decorator: Decorator) =>
        requestDelete([decorator], () => onRemoved?.(decorator.id)),
    }
  }, [
    open,
    requestDelete,
    canUpdate,
    canUpdatePhoto,
    canUpdateWorks,
    onRemoved,
  ])
}

export type DecoratorRowActions = ReturnType<typeof useDecoratorRowActions>
