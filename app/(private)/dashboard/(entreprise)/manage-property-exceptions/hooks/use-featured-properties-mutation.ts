"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { FEATURED_PROPERTY } from "@/constants/featured-property"
import type { PublishFeaturedPropertiesDto } from "@/features/featured-properties/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import { publishFeaturedPropertiesApi } from "../services/featured-properties.api"
import { MANAGED_FEATURED_PROPERTIES } from "../services/featured-properties.queries"

// Les actions d'écriture des biens d'exception : `publish`, qui remplace toute la liste. L'API répond avec la liste
// enregistrée : elle devient la lecture du back-office telle quelle (pas de seconde requête). La section publique de
// l'accueil lit l'API à chaque visite : rien à invalider ici.
export function useFeaturedPropertiesMutation() {
  const queryClient = useQueryClient()

  const publish = useMutation({
    mutationFn: (dto: PublishFeaturedPropertiesDto) =>
      publishFeaturedPropertiesApi(dto),
    onSuccess: (properties) => {
      queryClient.setQueryData(
        MANAGED_FEATURED_PROPERTIES.collection,
        properties
      )
      toast.success({ title: FEATURED_PROPERTY.success.publish })
    },
    onError: (error: Error) =>
      toast.error({
        title: FEATURED_PROPERTY.error.publish,
        description: userFacingMessage(error),
      }),
  })

  return { publish }
}
