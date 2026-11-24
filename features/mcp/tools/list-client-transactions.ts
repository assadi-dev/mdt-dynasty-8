import type { McpServer } from "@modelcontextprotocol/server"

import { TransactionsServicesImpl } from "@/features/transactions/services"

import {
  MCP_PAGE_SIZE_DEFAULT,
  mcpListClientTransactionsInputSchema,
} from "../dto/schema"
import { errorToolResult, jsonToolResult } from "./tool-result"

// `transaction:read`, vérifié par `TransactionsServicesImpl.collectionsByClient` au nom du compte du jeton. Les
// transactions d'un client supprimé en douce restent lisibles ; un client inconnu ou sans transaction rend une page vide.
export function registerListClientTransactionsTool(server: McpServer) {
  server.registerTool(
    "list_client_transactions",
    {
      title: "Lister les locations et ventes d'un client",
      description:
        "Liste les locations et ventes d'un client précis (son dossier), avec les mêmes filtres, tri et pagination que `list_transactions`, sauf le client qui est déjà fixé. Renvoie { items, total, page, pageSize, pageCount } : sans filtre, `total` est le nombre de contrats du client. Un client sans transaction rend une page vide. Pour trouver l'identifiant d'un client à partir de son nom, utiliser `list_clients` avec `search`.",
      inputSchema: mcpListClientTransactionsInputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ clientId, ...query }) => {
      try {
        const page = await TransactionsServicesImpl.collectionsByClient(
          clientId,
          { pageSize: MCP_PAGE_SIZE_DEFAULT, ...query }
        )
        return jsonToolResult(page)
      } catch (error) {
        return errorToolResult(error)
      }
    }
  )
}
