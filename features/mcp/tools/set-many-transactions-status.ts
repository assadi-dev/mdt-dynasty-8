import type { McpServer } from "@modelcontextprotocol/server"

import { TransactionsServicesImpl } from "@/features/transactions/services"

import { mcpSetManyTransactionsStatusInputSchema } from "../dto/schema"
import type { McpWriteAccess } from "../entities/type"
import { STATUS_CHANGE_ANNOTATIONS, STATUS_CHANGE_RULES } from "./status-change"
import { errorToolResult, jsonToolResult } from "./tool-result"

// `mcp:write` d'abord, puis `transaction:update`, vérifié par `TransactionsServicesImpl.setStatusMany` au nom du
// compte du jeton.
export function registerSetManyTransactionsStatusTool(
  server: McpServer,
  requireWriteAccess: McpWriteAccess
) {
  server.registerTool(
    "set_many_transactions_status",
    {
      title: "Changer le statut de plusieurs locations ou ventes",
      description: `Donne le même statut à plusieurs locations et ventes de l'agence immobilière Dynasty 8. ${STATUS_CHANGE_RULES} Renvoie { success, fail } : les identifiants au statut demandé (ceux qui l'avaient déjà compris, sans être réécrits) et, pour chaque échec, l'identifiant et sa raison ; un échec n'annule pas les autres.`,
      inputSchema: mcpSetManyTransactionsStatusInputSchema,
      annotations: STATUS_CHANGE_ANNOTATIONS,
    },
    async ({ ids, status }) => {
      try {
        await requireWriteAccess()
        return jsonToolResult(
          await TransactionsServicesImpl.setStatusMany({ ids, status })
        )
      } catch (error) {
        return errorToolResult(error)
      }
    }
  )
}
