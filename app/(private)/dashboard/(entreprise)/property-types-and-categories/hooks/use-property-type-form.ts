"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import {
  createPropertyTypeSchema,
  type CreatePropertyTypeDto,
  type PropertyType,
} from "@/features/property-types/dto/schema"

import { usePropertyTypeMutation } from "./use-property-type-mutation"

// Le formulaire d'ajout et de modification d'un type de bien. `type` présent : il modifie ce type ; absent :
// il en ajoute un. Le schéma est celui de la feature (une seule source de vérité avec l'API) : le nom est
// obligatoire, la visibilité vaut « visible » au départ d'un ajout. Le toast part de la mutation ; la fenêtre
// ne se ferme qu'à la réussite (`onSuccess`) : en cas d'échec, la saisie reste.
export function usePropertyTypeForm({
  type,
  onSuccess,
}: {
  type?: PropertyType
  onSuccess: () => void
}) {
  const { create, update } = usePropertyTypeMutation()

  const form = useForm<CreatePropertyTypeDto>({
    resolver: zodResolver(createPropertyTypeSchema),
    defaultValues: {
      name: type?.name ?? "",
      isVisible: type?.isVisible ?? true,
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    if (type) update.mutate({ id: type.id, dto: values }, { onSuccess })
    else create.mutate(values, { onSuccess })
  })

  return { form, onSubmit, isPending: create.isPending || update.isPending }
}
