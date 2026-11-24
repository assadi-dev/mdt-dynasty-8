import type { McpServer } from "@modelcontextprotocol/server"

import { TransactionsServicesImpl } from "@/features/transactions/services"

import { mcpGetTransactionInputSchema } from "../dto/schema"
import { errorToolResult, jsonToolResult } from "./tool-result"

// `transaction:read`, vérifié par `TransactionsServicesImpl.getById` au nom du compte du jeton.
export function registerGetTransactionTool(server: McpServer) {
  server.registerTool(
    "get_transaction",
    {
      title: "Lire une location ou une vente",
      description:
        "Rend une location ou une vente de l'agence : le client, le bien (nom, catégorie, type), le vendeur, le secteur, le mode (rental = location, sale = vente), le statut, les clés, le numéro de facture, le prix de base, la marge et les taxes figées, et le `total` (prix final). Les montants sont des dollars entiers ; une taxe `percent` est un pourcentage, une taxe `fixed` un montant.",
      inputSchema: mcpGetTransactionInputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      try {
        return jsonToolResult(await TransactionsServicesImpl.getById(id))
      } catch (error) {
        return errorToolResult(error)
      }
    }
  )
}
