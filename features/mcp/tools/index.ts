import type { McpServer } from "@modelcontextprotocol/server"

import { registerGetClientTool } from "./get-client"
import { registerGetFilterOptionsTool } from "./get-filter-options"
import { registerGetTransactionTool } from "./get-transaction"
import { registerListClientTransactionsTool } from "./list-client-transactions"
import { registerListClientsTool } from "./list-clients"
import { registerListTransactionsTool } from "./list-transactions"

// Tous les outils du serveur, en lecture seule : clients, locations et ventes, et les valeurs de leurs filtres.
export function registerTools(server: McpServer) {
  registerListClientsTool(server)
  registerGetClientTool(server)
  registerListTransactionsTool(server)
  registerGetTransactionTool(server)
  registerListClientTransactionsTool(server)
  registerGetFilterOptionsTool(server)
}
