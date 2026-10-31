"use client"

import { useState } from "react"

import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { usePhotoCropper } from "@/hooks/use-photo-cropper"
import { userFacingMessage } from "@/lib/http-error-message"

import { useDecoratorMutation } from "./use-decorator-mutation"

// La fenêtre « Changer la photo » : choisir et recadrer une photo, puis l'enregistrer
// (`PATCH /decorator/[id]/photo` après l'envoi du fichier), ou retirer la photo actuelle. Le toast part de la
// mutation ; la fenêtre ne se ferme qu'à la réussite (`onSuccess`).
export function useChangeDecoratorPhotoForm({
  decorator,
  onSuccess,
}: {
  decorator: Decorator
  onSuccess: () => void
}) {
  const { updatePhoto } = useDecoratorMutation()
  const photo = usePhotoCropper()
  // Le recadrage de la photo choisie précède l'envoi : le bouton reste pris pendant ce temps.
  const [isCropping, setCropping] = useState(false)

  const submit = async () => {
    if (!photo.source) return
    setCropping(true)
    const cropped = await photo.crop()
    setCropping(false)
    // Un recadrage raté : le message s'affiche sous le champ, rien ne part.
    if (!cropped) return
    updatePhoto.mutate({ id: decorator.id, photo: cropped }, { onSuccess })
  }

  const remove = () =>
    updatePhoto.mutate({ id: decorator.id, photo: null }, { onSuccess })

  return {
    photo,
    submit,
    remove,
    isPending: updatePhoto.isPending || isCropping,
    serverError: updatePhoto.error
      ? (userFacingMessage(updatePhoto.error) ?? DECORATOR.error.updatePhoto)
      : null,
  }
}
