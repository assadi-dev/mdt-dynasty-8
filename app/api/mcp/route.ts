import { requireMcpAuth } from "@better-auth/mcp"

import { handleApiError } from "@/app/api/api-handlers"
import { McpServicesImpl } from "@/features/mcp/services"
import { auth, MCP_RESOURCE } from "@/lib/auth"

// POST /api/mcp : le serveur MCP (JSON-RPC sur HTTP) que lisent Claude, ChatGPT et les autres assistants IA.
// `requireMcpAuth` vérifie le jeton d'accès OAuth (signature, émetteur, audience `MCP_RESOURCE`, expiration) et
// répond lui-même 401 / 403 avec les en-têtes que les clients MCP attendent ; seul POST est exporté (GET et
// DELETE : 405). Exception à `convention-api.md` : le transport MCP gère ses erreurs de protocole, le `catch`
// ne couvre que le passage du jeton aux services, dont le refus du compte (401 archivé ou suspendu, 403 sans
// `mcp:read`).
export const POST = requireMcpAuth(
  auth,
  async (request, claims) => {
    try {
      return await McpServicesImpl.handle(request, claims)
    } catch (error) {
      return handleApiError(error)
    }
  },
  { resource: MCP_RESOURCE }
)
