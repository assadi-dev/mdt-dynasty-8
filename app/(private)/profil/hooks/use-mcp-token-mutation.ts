"use client"

import { useMutation } from "@tanstack/react-query"

import { MCP_TOKEN } from "@/constants/mcp-token"
import type { CreateMcpTokenDto } from "@/features/mcp/dto/schema"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import { createMcpTokenApi } from "../services/mcp-token.api"

// Le jeton généré vit dans `create.data` : la carte l'affiche et `create.reset()` l'efface. Aucune clé de requête, aucun cache :
// c'est un secret rendu une seule fois. Le toast d'erreur part d'ici (titre générique, motif d'un refus en description).
export function useMcpTokenMutation() {
  const create = useMutation({
    // La saisie seule : TanStack Query ajoute un second argument (le contexte de la mutation) que l'appel d'API n'a pas à recevoir.
    mutationFn: (input: CreateMcpTokenDto) => createMcpTokenApi(input),
    onError: (error) =>
      toast.error({
        title: MCP_TOKEN.error.create,
        description: userFacingMessage(error),
      }),
  })

  return { create }
}
