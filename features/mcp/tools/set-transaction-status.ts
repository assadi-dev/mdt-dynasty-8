import type { McpServer } from "@modelcontextprotocol/server"

import { TransactionsServicesImpl } from "@/features/transactions/services"

import { mcpSetTransactionStatusInputSchema } from "../dto/schema"
import type { McpWriteAccess } from "../entities/type"
import { STATUS_CHANGE_ANNOTATIONS, STATUS_CHANGE_RULES } from "./status-change"
import { errorToolResult, jsonToolResult } from "./tool-result"

// `mcp:write` d'abord, puis `transaction:update`, vérifié par `TransactionsServicesImpl.update` au nom du compte du
// jeton. Seul le statut part au service : les clés et la facture ne changent pas par l'assistant.
export function registerSetTransactionStatusTool(
  server: McpServer,
  requireWriteAccess: McpWriteAccess
) {
  server.registerTool(
    "set_transaction_status",
    {
      title: "Changer le statut d'une location ou d'une vente",
      description: `Change le statut d'une seule location ou vente de l'agence immobilière Dynasty 8 et rend la transaction à jour. ${STATUS_CHANGE_RULES} Pour plusieurs transactions, utiliser \`set_many_transactions_status\`.`,
      inputSchema: mcpSetTransactionStatusInputSchema,
      annotations: STATUS_CHANGE_ANNOTATIONS,
    },
    async ({ id, status }) => {
      try {
        await requireWriteAccess()
        return jsonToolResult(
          await TransactionsServicesImpl.update(id, { status })
        )
      } catch (error) {
        return errorToolResult(error)
      }
    }
  )
}
