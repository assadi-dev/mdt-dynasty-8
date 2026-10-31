"use client"

import { useQuery } from "@tanstack/react-query"

import type { Decorator } from "@/features/decorators/dto/schema"

import { fetchDecoratorApi } from "../services/decorators.api"
import { DECORATORS } from "../services/decorators.queries"

// La fiche d'un décorateur (panneau de détail). `placeholder` : la ligne de la liste, montrée tout de suite
// pendant que la fiche se charge. `enabled: false` : plus de lecture (le panneau qui se referme n'a pas à
// relire une fiche que l'on vient de supprimer).
export function useFetchDecorator(
  id: string,
  placeholder?: Decorator,
  enabled = true
) {
  return useQuery({
    queryKey: DECORATORS.detail(id),
    queryFn: ({ signal }) => fetchDecoratorApi(id, signal),
    placeholderData: placeholder,
    enabled,
  })
}
