"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { PROPERTY_TYPES } from "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.queries"
import { PROPERTY_TYPE } from "@/constants/property-type"
import type {
  CreatePropertyTypeDto,
  UpdatePropertyTypeDto,
} from "@/features/property-types/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import { toFailureReasons } from "../services/classification.utils"
import {
  createPropertyTypeApi,
  removePropertyTypeApi,
  removePropertyTypesApi,
  setPropertyTypesVisibilityApi,
  updatePropertyTypeApi,
} from "../services/property-types.api"

// Les actions d'écriture d'un type de bien : `create`, `update`, `toggleVisibility`, `setVisibilityMany`,
// `remove` et `removeMany`. Chacune invalide les lectures qu'elle touche (`PROPERTY_TYPES.collection` : les pages, le
// total de l'onglet et les listes de choix des formulaires de bien), puis notifie par un toast. Il n'y a pas
// de fiche à part, donc rien à oublier.
export function usePropertyTypeMutation() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: PROPERTY_TYPES.collection })

  const create = useMutation({
    mutationFn: (dto: CreatePropertyTypeDto) => createPropertyTypeApi(dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: PROPERTY_TYPE.success.create })
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_TYPE.error.create,
        description: userFacingMessage(error),
      }),
  })

  const update = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdatePropertyTypeDto }) =>
      updatePropertyTypeApi(id, dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: PROPERTY_TYPE.success.update })
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_TYPE.error.update,
        description: userFacingMessage(error),
      }),
  })

  // L'interrupteur « Visible dans le catalogue » d'une ligne : ce seul champ change, le toast dit le
  // nouvel état.
  const toggleVisibility = useMutation({
    mutationFn: ({ id, isVisible }: { id: string; isVisible: boolean }) =>
      updatePropertyTypeApi(id, { isVisible }),
    onSuccess: (type) => {
      refresh()
      toast.success({
        title: type.isVisible
          ? PROPERTY_TYPE.success.show
          : PROPERTY_TYPE.success.hide,
      })
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_TYPE.error.toggle,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs types d'un coup (l'action groupée « Visible ») : l'API répond type par type. La liste se recharge
  // toujours, même en échec partiel. Tout réussi : toast de réussite (qui dit le nouvel état) ; rien de mis à
  // jour : toast d'erreur avec les raisons ; entre les deux : avertissement.
  const setVisibilityMany = useMutation({
    mutationFn: ({ ids, isVisible }: { ids: string[]; isVisible: boolean }) =>
      setPropertyTypesVisibilityApi(ids, isVisible),
    onSuccess: (result, { isVisible }) => {
      refresh()
      if (result.fail.length === 0) {
        toast.success({
          title: isVisible
            ? PROPERTY_TYPE.success.showMany
            : PROPERTY_TYPE.success.hideMany,
        })
      } else if (result.success.length === 0) {
        toast.error({
          title: PROPERTY_TYPE.error.visibilityMany,
          description: toFailureReasons(result.fail),
        })
      } else {
        toast.warning({
          title: PROPERTY_TYPE.partial.visibilityMany,
          description: toFailureReasons(result.fail),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_TYPE.error.visibilityMany,
        description: userFacingMessage(error),
      }),
  })

  // Un type : l'API répond sans corps (204) ou lève.
  const remove = useMutation({
    mutationFn: (id: string) => removePropertyTypeApi(id),
    onSuccess: () => {
      refresh()
      toast.success({ title: PROPERTY_TYPE.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_TYPE.error.delete,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs types : l'API répond type par type. La liste se recharge toujours, même en échec partiel.
  // Tout réussi : toast de réussite ; rien de supprimé : toast d'erreur avec les raisons ; entre les
  // deux : avertissement.
  const removeMany = useMutation({
    mutationFn: (ids: string[]) => removePropertyTypesApi(ids),
    onSuccess: (result) => {
      refresh()
      if (result.fail.length === 0) {
        toast.success({ title: PROPERTY_TYPE.success.deleteMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: PROPERTY_TYPE.error.deleteMany,
          description: toFailureReasons(result.fail),
        })
      } else {
        toast.warning({
          title: PROPERTY_TYPE.partial.deleteMany,
          description: toFailureReasons(result.fail),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_TYPE.error.deleteMany,
        description: userFacingMessage(error),
      }),
  })

  return {
    create,
    update,
    toggleVisibility,
    setVisibilityMany,
    remove,
    removeMany,
  }
}
