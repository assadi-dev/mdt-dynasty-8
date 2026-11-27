import type { McpServer } from "@modelcontextprotocol/server"

import type { McpWriteAccess } from "../entities/type"
import { registerGetClientTool } from "./get-client"
import { registerGetEmployeeTool } from "./get-employee"
import { registerGetFilterOptionsTool } from "./get-filter-options"
import { registerGetTransactionTool } from "./get-transaction"
import { registerListClientTransactionsTool } from "./list-client-transactions"
import { registerListClientsTool } from "./list-clients"
import { registerListEmployeesTool } from "./list-employees"
import { registerListTransactionsTool } from "./list-transactions"
import { registerSetManyTransactionsStatusTool } from "./set-many-transactions-status"
import { registerSetTransactionStatusTool } from "./set-transaction-status"

// Tous les outils du serveur : en lecture, les clients, les locations et ventes, les employés et les valeurs de leurs
// filtres ; en écriture, le statut des locations et ventes seulement, derrière `requireWriteAccess` (`mcp:write`).
export function registerTools(
  server: McpServer,
  requireWriteAccess: McpWriteAccess
) {
  registerListClientsTool(server)
  registerGetClientTool(server)
  registerListTransactionsTool(server)
  registerGetTransactionTool(server)
  registerListClientTransactionsTool(server)
  registerListEmployeesTool(server)
  registerGetEmployeeTool(server)
  registerGetFilterOptionsTool(server)
  registerSetTransactionStatusTool(server, requireWriteAccess)
  registerSetManyTransactionsStatusTool(server, requireWriteAccess)
}
