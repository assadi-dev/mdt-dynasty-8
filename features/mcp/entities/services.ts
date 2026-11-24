import type { McpClientInfo } from "./repository"
import type { McpAccessTokenClaims } from "./type"

export type McpServices = {
  // Sert une requête MCP (JSON-RPC sur HTTP) au nom du compte du jeton : chaque outil appelle les services de
  // l'agence, qui vérifient la session, le rôle et la permission comme pour un employé connecté. `claims` vient de
  // `requireMcpAuth` : le jeton est déjà vérifié. Lève UnauthenticatedError sans `sub`.
  handle(request: Request, claims: McpAccessTokenClaims): Promise<Response>
  // Le nom de l'application qui demande l'autorisation, pour la page d'autorisation. `requireUser` : seul un
  // employé connecté la voit. Lève UnauthenticatedError ; un client inconnu rend `{ name: null }`.
  describeClient(clientId: string): Promise<McpClientInfo>
}
