"use client"

import { useState } from "react"

import { EMPLOYEE } from "@/constants/employee"
import { SQUARE_ASPECT_RATIO, usePhotoCropper } from "@/hooks/use-photo-cropper"
import { userFacingMessage } from "@/lib/http-error-message"

import { useProfilePhotoMutation } from "./use-profile-photo-mutation"

// La fenêtre « Changer ma photo » : choisir et recadrer une photo **carrée 1:1**, puis l'enregistrer, ou
// retirer la photo actuelle. Le toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite
// (`onSuccess`).
export function useChangeProfilePhotoForm({
  employeeId,
  onSuccess,
}: {
  employeeId: string
  onSuccess: () => void
}) {
  const { updatePhoto } = useProfilePhotoMutation()
  const photo = usePhotoCropper({ aspectRatio: SQUARE_ASPECT_RATIO })
  // Le recadrage de la photo choisie précède l'envoi : le bouton reste pris pendant ce temps.
  const [isCropping, setCropping] = useState(false)

  const submit = async () => {
    if (!photo.source) return
    setCropping(true)
    const cropped = await photo.crop()
    setCropping(false)
    // Un recadrage raté : le message s'affiche sous le champ, rien ne part.
    if (!cropped) return
    updatePhoto.mutate({ employeeId, photo: cropped }, { onSuccess })
  }

  const remove = () =>
    updatePhoto.mutate({ employeeId, photo: null }, { onSuccess })

  return {
    photo,
    submit,
    remove,
    isPending: updatePhoto.isPending || isCropping,
    serverError: updatePhoto.error
      ? (userFacingMessage(updatePhoto.error) ?? EMPLOYEE.error.updatePhoto)
      : null,
  }
}
