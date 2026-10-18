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

// Un nouveau bien : champs vides, sans coffre, disponible. Le mode de commercialisation part sur
// « Location et vente » (les deux prix, comme la V1) ; l'étape 3 le confirmera ou le changera.
export const EMPTY_PROPERTY: CreatePropertyDto = {
  name: "",
  typeId: "",
  summary: "",
  isFurnished: false,
  storageType: "none",
  storageCapacity: null,
  description: "",
  address: "",
  x: null,
  y: null,
  commercialMode: "both",
  rentalPrice: null,
  sellingPrice: null,
  isAvailable: true,
  photos: [],
}

// Un bien enregistré, tel que le formulaire le reprend : ses champs, sans ceux de gestion.
export function toFormValues({
  id: _id,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  ...fields
}: Property): CreatePropertyDto {
  return fields
}

// Le formulaire d'ajout et de modification d'un bien, de ses quatre étapes. `property` présent :
// il modifie ce bien ; absent : il en ajoute un. Le schéma est celui de la feature (une seule
// source de vérité avec l'API). Le toast part de la mutation ; `onSuccess` n'est appelé qu'à la
// réussite (la page revient à la liste) : en cas d'échec, la saisie reste.
//
// `mode: "onTouched"` : un champ se valide quand on le quitte, puis à chaque frappe ; « Continuer »
// valide en plus les champs de son étape d'un coup (`form.trigger`).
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
    mode: "onTouched",
    defaultValues: property ? toFormValues(property) : EMPTY_PROPERTY,
  })

  // Le bien validé est envoyé en entier (modification comprise) : le service revérifie les
  // règles qui lient plusieurs champs sur le bien complet.
  const save = (values: CreateProperty) => {
    if (property) update.mutate({ id: property.id, ...values }, { onSuccess })
    else create.mutate(values, { onSuccess })
  }

  return { form, save, isPending: create.isPending || update.isPending }
}
