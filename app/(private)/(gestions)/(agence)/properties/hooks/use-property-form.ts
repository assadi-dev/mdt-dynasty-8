"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import {
  createPropertySchema,
  type CreateProperty,
  type CreatePropertyDto,
  type Property,
} from "@/features/properties/dto/schema"

import { usePropertyMutation } from "./use-property-mutation"

// Le formulaire d'ajout et de modification d'un bien. `property` présent : il modifie ce bien ;
// absent : il en ajoute un. Le schéma est celui de la feature (une seule source de vérité avec
// l'API). Le toast part de la mutation ; `onSuccess` n'est appelé qu'à la réussite (la page
// revient à la liste, la fenêtre se ferme) : en cas d'échec, la saisie reste.
export function usePropertyForm({
  property,
  onSuccess,
}: {
  property?: Property
  onSuccess: () => void
}) {
  const { create, update } = usePropertyMutation()

  const form = useForm<CreatePropertyDto, unknown, CreateProperty>({
    resolver: zodResolver(createPropertySchema),
    defaultValues: {
      name: property?.name ?? "",
      typeId: property?.typeId ?? "",
      categoryId: property?.categoryId ?? "",
      address: property?.address ?? "",
      description: property?.description ?? "",
      // Le prix se saisit dans un champ texte : le formulaire le garde en texte.
      price: property ? String(property.price) : "",
      isPublished: property?.isPublished ?? false,
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    if (property) update.mutate({ id: property.id, ...values }, { onSuccess })
    else create.mutate(values, { onSuccess })
  })

  return { form, onSubmit, isPending: create.isPending || update.isPending }
}
