"use client"

import { useMemo } from "react"

import type { Decorator } from "@/features/decorators/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { ChangeDecoratorPhotoModal } from "../components/modal/change-decorator-photo-modal"
import { DecoratorFormModal } from "../components/modal/decorator-form-modal"
import type { DecoratorAbilities } from "../types/decorator"
import { useDeleteDecoratorsModal } from "./use-delete-decorators-modal"

// La fenêtre du formulaire fait 600 px (maquette `decorateurs-formulaire.html`), un peu plus que `lg`, et
// défile sur un écran court : l'étape Photo, avec son recadrage, est la plus haute.
export const DECORATOR_FORM_MODAL = {
  size: "lg",
  contentClassName:
    "sm:max-w-[600px] max-h-[calc(100dvh-2rem)] overflow-y-auto",
  // Un formulaire ne se ferme pas par un faux clic à côté : la saisie serait perdue.
  disablePointerDismissal: true,
} as const

// Les actions du menu « ⋮ » d'une ligne et du panneau de détail. `create` ouvre la fenêtre d'ajout, `edit` la
// fenêtre « Modifier la fiche » (la même, préremplie), `changePhoto` la fenêtre « Changer la photo » et
// `remove` la confirmation de suppression, la même que celle de l'action groupée de la sélection ; `onDeleted` :
// ce qui suit la suppression (le panneau se ferme). Mêmes noms que les actions groupées de
// `use-decorators-selection-actions.tsx`, qui reçoivent une liste là où celles-ci reçoivent un décorateur.
export function useDecoratorRowActions({
  abilities,
}: {
  abilities: DecoratorAbilities
}) {
  const { open } = useModalController()
  const requestDelete = useDeleteDecoratorsModal()
  const { canUpdate, canUpdatePhoto } = abilities

  return useMemo(
    () => ({
      create: () =>
        open({
          components: (
            <DecoratorFormModal abilities={{ canUpdate, canUpdatePhoto }} />
          ),
          ...DECORATOR_FORM_MODAL,
        }),
      edit: (decorator: Decorator) =>
        open({
          components: (
            <DecoratorFormModal
              decorator={decorator}
              abilities={{ canUpdate, canUpdatePhoto }}
            />
          ),
          ...DECORATOR_FORM_MODAL,
        }),
      changePhoto: (decorator: Decorator) =>
        open({
          components: <ChangeDecoratorPhotoModal decorator={decorator} />,
          ...DECORATOR_FORM_MODAL,
        }),
      remove: (decorator: Decorator, onDeleted?: () => void) =>
        requestDelete([decorator], onDeleted),
    }),
    [open, requestDelete, canUpdate, canUpdatePhoto]
  )
}

export type DecoratorRowActions = ReturnType<typeof useDecoratorRowActions>
