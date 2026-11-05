"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { GALLERY } from "@/constants/gallery"
import type { PublishGalleryDto } from "@/features/gallery/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import { publishGalleryApi } from "../services/gallery.api"
import { MANAGED_GALLERY } from "../services/gallery.queries"

// Les actions d'écriture de la galerie : `publish`, qui remplace toute la galerie. L'API répond avec la galerie
// enregistrée : elle devient la lecture du back-office telle quelle (pas de seconde requête), et le brouillon
// qui la repartait s'efface. La section publique de l'accueil lit l'API à chaque visite : rien à invalider ici.
export function useGalleryMutation() {
  const queryClient = useQueryClient()

  const publish = useMutation({
    mutationFn: (dto: PublishGalleryDto) => publishGalleryApi(dto),
    onSuccess: (gallery) => {
      queryClient.setQueryData(MANAGED_GALLERY.collection, gallery)
      toast.success({ title: GALLERY.success.publish })
    },
    onError: (error: Error) =>
      toast.error({
        title: GALLERY.error.publish,
        description: userFacingMessage(error),
      }),
  })

  return { publish }
}
