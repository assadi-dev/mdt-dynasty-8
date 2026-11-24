import { createMcpHandler, McpServer } from "@modelcontextprotocol/server"

import { AccountsServicesImpl } from "@/features/accounts/services"

import type { McpServices } from "./entities/services"
import { McpReadRepositoriesImpl } from "./repositories/read"
import { registerListClientsTool } from "./tools/list-clients"

// Un serveur par requête (le protocole 2026-07-28 n'a pas de session) ; les outils sont déclarés ici.
// `legacy` reste à son défaut (`stateless`) : le serveur répond aussi aux clients du protocole 2025, que Claude et
// ChatGPT n'ont peut-être pas encore quitté. `legacy: "reject"` les refuserait.
function buildServer() {
  const server = new McpServer({ name: "dynasty-8", version: "1.0.0" })
  registerListClientsTool(server)
  return server
}

const handler = createMcpHandler(buildServer)

export const McpServicesImpl: McpServices = {
  async handle(request, claims) {
    return AccountsServicesImpl.runAsUser(claims.sub ?? "", () =>
      handler.fetch(request)
    )
  },

  async describeClient(clientId) {
    await AccountsServicesImpl.requireUser()
    return McpReadRepositoriesImpl.findPublicClient(clientId)
  },
}
