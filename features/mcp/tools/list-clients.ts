import type { McpServer } from "@modelcontextprotocol/server"

import { ClientsServicesImpl } from "@/features/clients/services"

import { MCP_PAGE_SIZE_DEFAULT, mcpListClientsInputSchema } from "../dto/schema"
import { errorToolResult, jsonToolResult } from "./tool-result"

// `client:read`, vérifié par `ClientsServicesImpl.collections` au nom du compte du jeton.
export function registerListClientsTool(server: McpServer) {
  server.registerTool(
    "list_clients",
    {
      title: "Lister les clients",
      description:
        "Liste les clients de l'agence immobilière Dynasty 8 (prénom, nom, téléphone, genre, décédé ou non, nombre de contrats et de documents), avec recherche, filtres, tri et pagination. Renvoie { items, total, page, pageSize, pageCount } : `total` compte tous les clients qui correspondent, pas seulement la page.",
      inputSchema: mcpListClientsInputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => {
      try {
        const page = await ClientsServicesImpl.collections({
          pageSize: MCP_PAGE_SIZE_DEFAULT,
          ...input,
        })
        return jsonToolResult(page)
      } catch (error) {
        return errorToolResult(error)
      }
    }
  )
}
