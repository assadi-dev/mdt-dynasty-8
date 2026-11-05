"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import {
  createPropertyCategorySchema,
  type CreatePropertyCategoryDto,
  type PropertyCategory,
} from "@/features/property-categories/dto/schema"

import { usePropertyCategoryMutation } from "./use-property-category-mutation"

// Le formulaire d'ajout et de modification d'une catégorie de bien. `category` présente : il modifie cette
// catégorie ; absente : il en ajoute une. Le schéma est celui de la feature (une seule source de vérité avec
// l'API) : le nom est le seul champ saisi. Le toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite
// (`onSuccess`) : en cas d'échec, la saisie reste.
export function usePropertyCategoryForm({
  category,
  onSuccess,
}: {
  category?: PropertyCategory
  onSuccess: () => void
}) {
  const { create, update } = usePropertyCategoryMutation()

  const form = useForm<CreatePropertyCategoryDto>({
    resolver: zodResolver(createPropertyCategorySchema),
    // La visibilité n'a pas de champ dans le formulaire, mais le schéma la remet à « visible » : on repart de celle de la
    // catégorie, pour qu'une modification du nom ne démasque pas une catégorie masquée.
    defaultValues: {
      name: category?.name ?? "",
      isVisible: category?.isVisible ?? true,
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    if (category) update.mutate({ id: category.id, dto: values }, { onSuccess })
    else create.mutate(values, { onSuccess })
  })

  return { form, onSubmit, isPending: create.isPending || update.isPending }
}
