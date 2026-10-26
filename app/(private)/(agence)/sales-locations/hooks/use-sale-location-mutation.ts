"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { SALE_LOCATION } from "@/constants/sale-location"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  removeSaleLocationApi,
  removeSaleLocationsApi,
} from "../services/sale-locations.api"
import { SALE_LOCATIONS } from "../services/sale-locations.queries"
import { toFailureReasons } from "../services/sale-locations.utils"

// Les actions d'écriture d'une location ou vente : pour l'instant `remove` et `removeMany` (l'ajout et la
// modification viendront avec leurs fenêtres). Chacune invalide les lectures qu'elle touche
// (`SALE_LOCATIONS.collection`), puis notifie par un toast. Il n'y a pas de fiche à part, donc rien à
// oublier.
export function useSaleLocationMutation() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: SALE_LOCATIONS.collection })

  // Une transaction : l'API répond sans corps (204) ou lève.
  const remove = useMutation({
    mutationFn: (id: string) => removeSaleLocationApi(id),
    onSuccess: () => {
      refresh()
      toast.success({ title: SALE_LOCATION.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: SALE_LOCATION.error.delete,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs transactions : l'API répond une par une. La liste se recharge toujours, même en échec
  // partiel. Tout réussi : toast de réussite ; rien de supprimé : toast d'erreur avec les raisons ; entre
  // les deux : avertissement.
  const removeMany = useMutation({
    mutationFn: (ids: string[]) => removeSaleLocationsApi(ids),
    onSuccess: (result) => {
      refresh()
      if (result.fail.length === 0) {
        toast.success({ title: SALE_LOCATION.success.deleteMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: SALE_LOCATION.error.deleteMany,
          description: toFailureReasons(result.fail),
        })
      } else {
        toast.warning({
          title: SALE_LOCATION.partial.deleteMany,
          description: toFailureReasons(result.fail),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: SALE_LOCATION.error.deleteMany,
        description: userFacingMessage(error),
      }),
  })

  return { remove, removeMany }
}
