"use client"

import type { Property } from "@/features/properties/dto/schema"

import { useDeletePropertiesModal } from "./use-delete-properties-modal"
import { usePropertyMutation } from "./use-property-mutation"

// Les actions groupées de la barre de sélection. `remove` ouvre la confirmation de suppression (la même
// fenêtre que l'action de ligne). Les quatre autres s'exécutent tout de suite (rien de destructif, pas de
// confirmation) : « Rendre disponible » / « indisponible » et « Rendre visible » (mise en ligne) / « Masquer ».
// Elles n'envoient que les biens que l'action change. La sélection se vide (`onDone`) une fois les biens
// supprimés ou modifiés ; sur un échec, même partiel, elle reste pour un nouvel essai. `isPending` : une action
// groupée est en cours (la barre désactive ses boutons).
export function usePropertiesSelectionActions({
  onDeleted,
  onUpdated,
}: {
  onDeleted: () => void
  onUpdated: () => void
}) {
  const requestDelete = useDeletePropertiesModal()
  const { setAvailableMany, setOnlineMany } = usePropertyMutation()

  return {
    remove: (properties: Property[]) => requestDelete(properties, onDeleted),
    setAvailable: (properties: Property[], isAvailable: boolean) =>
      setAvailableMany.mutate(
        {
          ids: properties
            .filter((property) => property.isAvailable !== isAvailable)
            .map((property) => property.id),
          isAvailable,
        },
        { onSuccess: (result) => result.fail.length === 0 && onUpdated() }
      ),
    setOnline: (properties: Property[], isOnline: boolean) =>
      setOnlineMany.mutate(
        {
          ids: properties
            .filter((property) => property.isOnline !== isOnline)
            .map((property) => property.id),
          isOnline,
        },
        { onSuccess: (result) => result.fail.length === 0 && onUpdated() }
      ),
    isPending: setAvailableMany.isPending || setOnlineMany.isPending,
  }
}
