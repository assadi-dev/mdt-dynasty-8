import type { McpServer } from "@modelcontextprotocol/server"

import { TransactionsServicesImpl } from "@/features/transactions/services"

import {
  MCP_PAGE_SIZE_DEFAULT,
  mcpListTransactionsInputSchema,
} from "../dto/schema"
import { errorToolResult, jsonToolResult } from "./tool-result"

// `transaction:read`, vérifié par `TransactionsServicesImpl.collections` au nom du compte du jeton.
export function registerListTransactionsTool(server: McpServer) {
  server.registerTool(
    "list_transactions",
    {
      title: "Lister les locations et ventes",
      description:
        "Liste les locations et ventes de l'agence immobilière Dynasty 8, de la plus récente à la plus ancienne par défaut, avec recherche, filtres (statut, mode location ou vente, type de transaction, secteur, catégorie et type du bien, client, bien, vendeur), tri et pagination. Chaque ligne porte le client, le bien, le vendeur, le secteur, le statut, le prix de base, la marge, les taxes et le `total`. Renvoie { items, total, page, pageSize, pageCount } : `total` compte toutes les transactions qui correspondent, pas seulement la page. Les filtres par identifiant (types, secteurs, catégories) se lisent avec `get_filter_options`.",
      inputSchema: mcpListTransactionsInputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => {
      try {
        const page = await TransactionsServicesImpl.collections({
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
