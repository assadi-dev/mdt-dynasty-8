import { createMcpHandler, McpServer } from "@modelcontextprotocol/server"

import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import { ValidationError } from "@/lib/errors"

import { mcpValidator } from "./dto/validator"
import type { McpServices } from "./entities/services"
import { McpReadRepositoriesImpl } from "./repositories/read"
import { McpWriteRepositoriesImpl } from "./repositories/write"
import { registerTools } from "./tools"

// Les outils qui écrivent demandent `mcp:write` en plus de `mcp:read` et de la permission de la donnée modifiée.
// Vérifié à chaque appel, au nom du compte du jeton : le rôle système l'a d'office.
const requireWriteAccess = () =>
  AccountsServicesImpl.requirePermission("mcp:write")

// Un serveur par requête (le protocole 2026-07-28 n'a pas de session) ; les outils sont déclarés ici.
// `legacy` reste à son défaut (`stateless`) : le serveur répond aussi aux clients du protocole 2025, que Claude et
// ChatGPT n'ont peut-être pas encore quitté. `legacy: "reject"` les refuserait.
function buildServer() {
  const server = new McpServer({ name: "dynasty-8", version: "1.0.0" })
  registerTools(server, requireWriteAccess)
  return server
}

const handler = createMcpHandler(buildServer)

export const McpServicesImpl: McpServices = {
  async handle(request, claims) {
    return AccountsServicesImpl.runAsUser(claims.sub ?? "", async () => {
      // Tout le serveur demande `mcp:read`, quelle que soit l'origine du jeton (OAuth, « Mon profil », développement). Vérifié à
      // chaque requête : un jeton déjà émis cesse de servir dès que le droit est retiré. Le rôle système l'a d'office, comme toute
      // action du catalogue, sans ligne en base.
      await AccountsServicesImpl.requirePermission("mcp:read")
      return handler.fetch(request)
    })
  },

  async describeClient(clientId) {
    await AccountsServicesImpl.requireUser()
    return McpReadRepositoriesImpl.findPublicClient(clientId)
  },

  endpointUrl() {
    return McpReadRepositoriesImpl.resourceUrl()
  },

  async createToken(dto = {}) {
    // Les droits d'abord, la saisie ensuite : sans eux, aucune réponse ne renseigne sur le format attendu.
    const currentUser = await AccountsServicesImpl.requirePermission("mcp:read")
    const result = mcpValidator.validateCreateToken(dto)
    if (!result.success) throw new ValidationError(result.error)
    const { token, expiresAt, resource } =
      await McpWriteRepositoriesImpl.signAccessToken(
        currentUser.id,
        result.data.hours
      )
    // Après la signature : un jeton qui n'a pas pu être signé ne laisse aucune ligne. Ni le jeton ni sa durée dans le journal.
    await AuditServicesImpl.record({
      authorId: currentUser.employeeId,
      action: "account.mcp-token-created",
      targetId: currentUser.id,
      targetLabel: null,
    })
    return { token, expiresAt, url: resource }
  },
}
