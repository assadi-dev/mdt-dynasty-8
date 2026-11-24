import { headers } from "next/headers"

import { auth, MCP_RESOURCE } from "@/lib/auth"

import type { IMcpReadRepository } from "../entities/repository"

export const McpReadRepositoriesImpl: IMcpReadRepository = {
  async findPublicClient(clientId) {
    try {
      const client = await auth.api.getOAuthClientPublic({
        headers: await headers(),
        query: { client_id: clientId },
      })
      return { name: client.client_name?.trim() || null }
    } catch {
      // Client inconnu, désactivé ou lecture refusée : la page montre un nom générique.
      return { name: null }
    }
  },

  resourceUrl() {
    return MCP_RESOURCE
  },
}
