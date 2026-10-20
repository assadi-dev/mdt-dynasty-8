"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import { PROPERTY } from "@/constants/property"
import {
  createPropertySchema,
  type CreateProperty,
  type CreatePropertyDto,
  type Property,
} from "@/features/properties/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import { PhotosUploadError } from "../services/properties.utils"
import { usePropertyMutation } from "./use-property-mutation"
import { usePropertyPhotosUpload } from "./use-property-photos-upload"

// Un nouveau bien : champs vides, sans coffre, en location et vente (les deux prix, comme la V1), en
// ligne et disponible.
export const EMPTY_PROPERTY: CreatePropertyDto = {
  name: "",
  typeId: "",
  categoryId: "",
  tagline: "",
  isFurnished: false,
  chestType: "none",
  chestCapacity: null,
  description: "",
  address: "",
  mapView: null,
  commercialMode: "both",
  rentalPrice: null,
  salePrice: null,
  isOnline: true,
  isAvailable: true,
  photos: [],
}

// Un bien enregistré, tel que le formulaire le reprend : ses champs, sans ceux de gestion. Un prix ou
// une capacité de coffre à 0 (« non concerné ») redevient un champ vide : s'il se déverrouille, il
// attend une saisie.
export function toFormValues({
  id: _id,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  ...fields
}: Property): CreatePropertyDto {
  return {
    ...fields,
    chestCapacity: fields.chestCapacity || null,
    rentalPrice: fields.rentalPrice || null,
    salePrice: fields.salePrice || null,
  }
}

// Le formulaire d'ajout et de modification d'un bien, de ses quatre étapes. `property` présent :
// il modifie ce bien ; absent : il en ajoute un. Le schéma est celui de la feature (une seule
// source de vérité avec l'API). Le toast part de la mutation ; `onSuccess` n'est appelé qu'à la
// réussite (la page revient à la liste) : en cas d'échec, la saisie reste.
//
// L'ajout se fait en deux temps : les photos partent d'abord (`usePropertyPhotosUpload`, elles donnent
// chacune l'id de leur média), puis le bien est créé en une seule requête avec ces ids. `onSettled` est
// appelé à la fin de l'ajout, réussi ou non (le formulaire y ferme sa fenêtre d'attente) ; si des photos
// sont refusées, le bien n'est pas créé et le toast dit lesquelles.
//
// `mode: "onChange"` : un champ se revalide à chaque modification, si bien que l'erreur laissée par
// un « Continuer » refusé disparaît dès que le champ est corrigé (avec `onTouched`, elle resterait
// jusqu'à ce qu'on le quitte). « Continuer » valide en plus les champs de son étape d'un coup
// (`form.trigger`), c'est lui qui fait apparaître les erreurs des champs encore vides.
export function usePropertyForm({
  property,
  onSuccess,
  onSettled,
}: {
  property?: Property
  onSuccess: () => void
  onSettled?: () => void
}) {
  const { create, update } = usePropertyMutation()
  const { upload, isUploading } = usePropertyPhotosUpload()

  const form = useForm<CreatePropertyDto, unknown, CreateProperty>({
    resolver: zodResolver(createPropertySchema),
    mode: "onChange",
    defaultValues: property ? toFormValues(property) : EMPTY_PROPERTY,
  })

  // Le bien validé est envoyé en entier (modification comprise) : le service revérifie les
  // règles qui lient plusieurs champs sur le bien complet.
  const save = async (values: CreateProperty) => {
    if (property) {
      update.mutate({ id: property.id, ...values }, { onSuccess })
      return
    }
    try {
      const photos = await upload(values.photos)
      create.mutate({ ...values, photos }, { onSuccess, onSettled })
    } catch (error) {
      toast.error({
        title: PROPERTY.photosUpload.title,
        description:
          error instanceof PhotosUploadError
            ? error.description
            : userFacingMessage(error),
      })
      onSettled?.()
    }
  }

  return {
    form,
    save,
    isPending: create.isPending || update.isPending || isUploading,
  }
}
