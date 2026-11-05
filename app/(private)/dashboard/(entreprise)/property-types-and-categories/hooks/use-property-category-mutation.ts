"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { PROPERTY_CATEGORIES } from "@/app/(private)/dashboard/(entreprise)/properties/services/property-options.queries"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import type {
  CreatePropertyCategoryDto,
  UpdatePropertyCategoryDto,
} from "@/features/property-categories/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import { toFailureReasons } from "../services/classification.utils"
import {
  createPropertyCategoryApi,
  removePropertyCategoriesApi,
  removePropertyCategoryApi,
  setPropertyCategoriesVisibilityApi,
  updatePropertyCategoryApi,
} from "../services/property-categories.api"

// Les actions d'écriture d'une catégorie de bien : `create`, `update`, `toggleVisibility`, `setVisibilityMany`,
// `remove` et `removeMany`. Chacune
// invalide les lectures qu'elle touche (`PROPERTY_CATEGORIES.collection` : les pages, le total de l'onglet et
// les listes de choix des formulaires), puis notifie par un toast. Il n'y a pas de fiche à part, donc rien à
// oublier.
export function usePropertyCategoryMutation() {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: PROPERTY_CATEGORIES.collection })

  const create = useMutation({
    mutationFn: (dto: CreatePropertyCategoryDto) =>
      createPropertyCategoryApi(dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: PROPERTY_CATEGORY.success.create })
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_CATEGORY.error.create,
        description: userFacingMessage(error),
      }),
  })

  const update = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdatePropertyCategoryDto }) =>
      updatePropertyCategoryApi(id, dto),
    onSuccess: () => {
      refresh()
      toast.success({ title: PROPERTY_CATEGORY.success.update })
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_CATEGORY.error.update,
        description: userFacingMessage(error),
      }),
  })

  // L'interrupteur « Visible dans le catalogue » d'une ligne : ce seul champ change, le toast dit le nouvel état.
  const toggleVisibility = useMutation({
    mutationFn: ({ id, isVisible }: { id: string; isVisible: boolean }) =>
      updatePropertyCategoryApi(id, { isVisible }),
    onSuccess: (category) => {
      refresh()
      toast.success({
        title: category.isVisible
          ? PROPERTY_CATEGORY.success.show
          : PROPERTY_CATEGORY.success.hide,
      })
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_CATEGORY.error.toggle,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs catégories d'un coup (l'action groupée « Visible ») : l'API répond catégorie par catégorie. La liste
  // se recharge toujours, même en échec partiel. Tout réussi : toast de réussite (qui dit le nouvel état) ; rien de
  // mis à jour : toast d'erreur avec les raisons ; entre les deux : avertissement.
  const setVisibilityMany = useMutation({
    mutationFn: ({ ids, isVisible }: { ids: string[]; isVisible: boolean }) =>
      setPropertyCategoriesVisibilityApi(ids, isVisible),
    onSuccess: (result, { isVisible }) => {
      refresh()
      if (result.fail.length === 0) {
        toast.success({
          title: isVisible
            ? PROPERTY_CATEGORY.success.showMany
            : PROPERTY_CATEGORY.success.hideMany,
        })
      } else if (result.success.length === 0) {
        toast.error({
          title: PROPERTY_CATEGORY.error.visibilityMany,
          description: toFailureReasons(result.fail),
        })
      } else {
        toast.warning({
          title: PROPERTY_CATEGORY.partial.visibilityMany,
          description: toFailureReasons(result.fail),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_CATEGORY.error.visibilityMany,
        description: userFacingMessage(error),
      }),
  })

  // Une catégorie : l'API répond sans corps (204) ou lève.
  const remove = useMutation({
    mutationFn: (id: string) => removePropertyCategoryApi(id),
    onSuccess: () => {
      refresh()
      toast.success({ title: PROPERTY_CATEGORY.success.delete })
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_CATEGORY.error.delete,
        description: userFacingMessage(error),
      }),
  })

  // Plusieurs catégories : l'API répond catégorie par catégorie. La liste se recharge toujours, même en
  // échec partiel. Tout réussi : toast de réussite ; rien de supprimé : toast d'erreur avec les raisons ;
  // entre les deux : avertissement.
  const removeMany = useMutation({
    mutationFn: (ids: string[]) => removePropertyCategoriesApi(ids),
    onSuccess: (result) => {
      refresh()
      if (result.fail.length === 0) {
        toast.success({ title: PROPERTY_CATEGORY.success.deleteMany })
      } else if (result.success.length === 0) {
        toast.error({
          title: PROPERTY_CATEGORY.error.deleteMany,
          description: toFailureReasons(result.fail),
        })
      } else {
        toast.warning({
          title: PROPERTY_CATEGORY.partial.deleteMany,
          description: toFailureReasons(result.fail),
        })
      }
    },
    onError: (error: Error) =>
      toast.error({
        title: PROPERTY_CATEGORY.error.deleteMany,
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
