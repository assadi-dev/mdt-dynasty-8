"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useQueryClient } from "@tanstack/react-query"
import { useMemo } from "react"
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

import { PROPERTIES } from "../services/properties.queries"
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
    // Pas de type ni d'adresse (facultatifs) : le champ est vide (`""`), pas `null`.
    typeId: fields.typeId ?? "",
    address: fields.address ?? "",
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
// L'enregistrement se fait en deux temps : les photos locales partent d'abord (`usePropertyPhotosUpload`,
// elles donnent chacune l'id de leur média), puis le bien est créé ou modifié en une seule requête avec la
// liste entière de ses photos, dans l'ordre. En modification, la liste n'est envoyée que si elle a changé
// (photos ajoutées, retirées ou réordonnées). `onSettled` est appelé à la fin, réussie ou non (le
// formulaire y ferme sa fenêtre d'attente) ; si des photos sont refusées, le bien n'est ni créé ni modifié
// et le toast dit lesquelles.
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
  const queryClient = useQueryClient()
  // Les photos du bien déjà enregistrées : leur id est celui de leur média, elles ne repartent pas.
  const storedIds = useMemo(
    () => property?.photos.map((photo) => photo.id) ?? [],
    [property]
  )
  const { upload, isUploading, hasLocalPhotos } =
    usePropertyPhotosUpload(storedIds)

  const form = useForm<CreatePropertyDto, unknown, CreateProperty>({
    resolver: zodResolver(createPropertySchema),
    mode: "onChange",
    defaultValues: property ? toFormValues(property) : EMPTY_PROPERTY,
  })

  // Le bien validé est envoyé en entier (modification comprise) : le service revérifie les
  // règles qui lient plusieurs champs sur le bien complet.
  //
  // `stay` (modification seulement) : on reste sur la page après la réussite, sans appeler `onSuccess` (« Enregistrer » du
  // haut de la page). Le bien rendu par l'API remplace alors celui du cache et le formulaire repart de lui : ses photos
  // locales deviennent celles du bien (sans cela, le prochain enregistrement les prendrait encore pour nouvelles), et le
  // texte reprend la forme que le serveur lui a donnée.
  const save = async (
    values: CreateProperty,
    { stay = false }: { stay?: boolean } = {}
  ) => {
    let photos
    try {
      photos = await upload(values.photos)
    } catch (error) {
      toast.error({
        title: PROPERTY.photosUpload.title,
        description:
          error instanceof PhotosUploadError
            ? error.description
            : userFacingMessage(error),
      })
      onSettled?.()
      return
    }

    const options = { onSuccess, onSettled }
    if (!property) {
      create.mutate({ ...values, photos }, options)
      return
    }
    // La liste des photos ne part que si elle a changé : sinon la modification ne les touche pas (la clé
    // `photos` n'est pas envoyée du tout).
    const { photos: _local, ...fields } = values
    const unchanged =
      property.photos.length === photos.length &&
      property.photos.every((photo, index) => photo.id === photos[index].id)
    update.mutate(
      { id: property.id, ...fields, ...(unchanged ? {} : { photos }) },
      stay
        ? {
            onSuccess: (saved) => {
              queryClient.setQueryData(PROPERTIES.detail(saved.id), saved)
              form.reset(toFormValues(saved))
            },
            onSettled,
          }
        : options
    )
  }

  return {
    form,
    save,
    isPending: create.isPending || update.isPending || isUploading,
    // Une photo qui n'est pas encore celle du bien : l'enregistrement est long, le formulaire le dit.
    hasLocalPhotos,
  }
}
