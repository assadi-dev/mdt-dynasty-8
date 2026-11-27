import type { CreateMcpTokenDto, McpToken } from "../dto/schema"
import type { McpClientInfo } from "./repository"
import type { McpAccessTokenClaims } from "./type"

export type McpServices = {
  // Sert une requête MCP (JSON-RPC sur HTTP) au nom du compte du jeton : chaque outil appelle les services de
  // l'agence, qui vérifient la session, le rôle et la permission comme pour un employé connecté. `claims` vient de
  // `requireMcpAuth` : le jeton est déjà vérifié. Le compte doit avoir `mcp:read` (le rôle système l'a d'office), revérifié à chaque
  // requête. Lève UnauthenticatedError (sans `sub`, compte archivé ou suspendu), ForbiddenError (sans `mcp:read`). Les outils qui écrivent
  // demandent en plus `mcp:write`, vérifié à leur appel : le refus est un résultat d'outil `isError`.
  handle(request: Request, claims: McpAccessTokenClaims): Promise<Response>
  // Le nom de l'application qui demande l'autorisation, pour la page d'autorisation. `requireUser` : seul un
  // employé connecté la voit. Lève UnauthenticatedError ; un client inconnu rend `{ name: null }`.
  describeClient(clientId: string): Promise<McpClientInfo>
  // L'adresse du serveur MCP, celle qu'un employé donne à son assistant IA (Mon profil › MCP) : `BETTER_AUTH_URL` + `/api/mcp`, la
  // même que l'audience des jetons. **Publique** (déjà annoncée par `/.well-known/oauth-protected-resource`) : ni session ni permission.
  endpointUrl(): string
  // Génère un jeton d'accès MCP **au nom de l'employé connecté** (Mon profil › MCP), valable 1 h, 8 h (défaut), 24 h, 30 jours, 6 mois, 12 mois ou « jamais » (10 ans) : les droits
  // sont ceux de son rôle, ni plus ni moins. Le jeton est rendu **une seule fois** et ne se révoque pas un à un avant son expiration
  // (l'archivage ou la suspension du compte et le retrait de `mcp:read` le coupent). Demande `mcp:read` (par défaut, le seul rôle système). Écrit
  // `account.mcp-token-created` dans le journal, sans le jeton ni la durée. Lève UnauthenticatedError, ForbiddenError,
  // ValidationError.
  createToken(dto?: CreateMcpTokenDto): Promise<McpToken>
}
