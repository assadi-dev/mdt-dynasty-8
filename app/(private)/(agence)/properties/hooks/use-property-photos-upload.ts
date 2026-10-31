"use client"

import { useCallback, useMemo, useRef, useState } from "react"

import type { PropertyPhotoInput } from "@/features/property-photos/dto/schema"

import { uploadPhotosApi } from "../services/properties.api"
import { PhotosUploadError } from "../services/properties.utils"

// L'envoi des photos d'un bien, au clic sur « Publier le bien » ou « Enregistrer » : les photos du formulaire
// sont de deux sortes. Celles du bien, déjà enregistrées (`storedIds` : leur id est celui de leur média),
// ne partent pas. Les autres sont locales (un id d'Uppy, un aperçu `blob:`) : `upload` les envoie et rend
// la liste entière avec l'id du média de chacune, dans le même ordre (la première est la couverture).
//
// Une photo déjà partie n'est pas renvoyée : si l'enregistrement échoue ensuite (ou si une autre photo a
// été refusée), le nouvel essai n'envoie que ce qui manque, au lieu de laisser un média de plus par essai.
// Les photos retirées entre deux essais restent envoyées : un média sans bien, qu'aucune purge ne ramasse
// encore (`decisions/medias.md`).
export function usePropertyPhotosUpload(storedIds: readonly string[] = []) {
  // L'id local d'une photo (celui d'Uppy) → l'id de son média.
  const uploaded = useRef(new Map<string, string>())
  const [isUploading, setIsUploading] = useState(false)
  const stored = useMemo(() => new Set(storedIds), [storedIds])

  // Y a-t-il une photo qui n'est pas encore celle du bien ? (Même déjà envoyée : l'enregistrement reste à faire.)
  const hasLocalPhotos = useCallback(
    (photos: readonly PropertyPhotoInput[]) =>
      photos.some((photo) => !stored.has(photo.id)),
    [stored]
  )

  const upload = useCallback(
    async (photos: PropertyPhotoInput[]): Promise<PropertyPhotoInput[]> => {
      setIsUploading(true)
      try {
        const pending = photos.filter(
          (photo) => !stored.has(photo.id) && !uploaded.current.has(photo.id)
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

        // L'aperçu (local, ou l'adresse `/api/v1/media` du bien) ne part pas avec lui : le média porte l'image.
        return photos.map((photo) => ({
          id: uploaded.current.get(photo.id) ?? photo.id,
          name: photo.name,
        }))
      } finally {
        setIsUploading(false)
      }
    },
    [stored]
  )

  return { upload, isUploading, hasLocalPhotos }
}
