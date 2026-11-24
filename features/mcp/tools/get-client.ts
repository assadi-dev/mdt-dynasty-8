import type { McpServer } from "@modelcontextprotocol/server"

import { ClientsServicesImpl } from "@/features/clients/services"

import { mcpGetClientInputSchema } from "../dto/schema"
import { errorToolResult, jsonToolResult } from "./tool-result"

// `client:read`, vérifié par `ClientsServicesImpl.getById` au nom du compte du jeton.
export function registerGetClientTool(server: McpServer) {
  server.registerTool(
    "get_client",
    {
      title: "Lire un client",
      description:
        "Rend la fiche d'un client de l'agence immobilière Dynasty 8 : prénom, nom, téléphone, genre, décédé ou non, nombre de contrats et de documents, dates. Pour retrouver un client par son nom, utiliser `list_clients` avec `search` ; pour ses locations et ventes, `list_client_transactions`.",
      inputSchema: mcpGetClientInputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      try {
        return jsonToolResult(await ClientsServicesImpl.getById(id))
      } catch (error) {
        return errorToolResult(error)
      }
    }
  )
}
