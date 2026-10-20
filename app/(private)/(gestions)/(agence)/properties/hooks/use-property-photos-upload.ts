"use client"

import { useCallback, useRef, useState } from "react"

import type { PropertyPhotoInput } from "@/features/property-photos/dto/schema"

import { uploadPhotosApi } from "../services/properties.api"
import { PhotosUploadError } from "../services/properties.utils"

// L'envoi des photos d'un nouveau bien, au clic sur « Publier le bien » : les photos du formulaire sont
// locales (un id d'Uppy, un aperçu `blob:`), `upload` les envoie et rend les mêmes photos avec l'id de leur
// média, dans le même ordre (la première est la couverture).
//
// Une photo déjà partie n'est pas renvoyée : si la création du bien échoue ensuite (ou si une autre photo a
// été refusée), le nouvel essai n'envoie que ce qui manque, au lieu de laisser un média de plus par essai.
// Les photos retirées entre deux essais restent envoyées : un média sans bien, qu'aucune purge ne ramasse
// encore (`decisions/medias.md`).
export function usePropertyPhotosUpload() {
  // L'id local d'une photo (celui d'Uppy) → l'id de son média.
  const uploaded = useRef(new Map<string, string>())
  const [isUploading, setIsUploading] = useState(false)

  const upload = useCallback(
    async (photos: PropertyPhotoInput[]): Promise<PropertyPhotoInput[]> => {
      setIsUploading(true)
      try {
        const pending = photos.filter(
          (photo) => !uploaded.current.has(photo.id)
        )
        const outcomes =
          pending.length > 0 ? await uploadPhotosApi(pending) : []

        const failures: string[] = []
        outcomes.forEach((outcome, index) => {
          if (outcome.ok)
            uploaded.current.set(pending[index].id, outcome.mediaId)
          else failures.push(outcome.reason)
        })
        if (failures.length > 0) {
          throw new PhotosUploadError(failures, pending.length)
        }

        // L'aperçu local ne part pas avec le bien : le média porte l'image.
        return photos.map((photo) => ({
          id: uploaded.current.get(photo.id) ?? photo.id,
          name: photo.name,
        }))
      } finally {
        setIsUploading(false)
      }
    },
    []
  )

  return { upload, isUploading }
}
