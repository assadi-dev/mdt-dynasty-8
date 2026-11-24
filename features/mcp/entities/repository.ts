// L'application cliente que l'employé s'apprête à autoriser (Claude, ChatGPT…), telle que la publie son
// Client ID Metadata Document : seul le nom s'affiche sur la page d'autorisation.
export type McpClientInfo = { name: string | null }

export interface IMcpReadRepository {
  // Le nom public du client OAuth `clientId` ; `name: null` s'il est inconnu, désactivé ou sans nom. Lit au nom de
  // la session en cours (le serveur d'autorisation l'exige) : ne lève jamais, la page d'autorisation reste utilisable.
  findPublicClient(clientId: string): Promise<McpClientInfo>
  // L'adresse publique du serveur MCP (`BETTER_AUTH_URL` + `/api/mcp`) : la ressource protégée à laquelle les jetons sont liés
  // (audience). Pas d'accès à la base ; une adresse qui en différerait ferait refuser le jeton.
  resourceUrl(): string
}

// Un jeton d'accès signé : le jeton, sa fin de validité (celle de son `exp`) et la ressource MCP à laquelle il est lié.
export type McpSignedToken = {
  token: string
  expiresAt: Date
  resource: string
}

export interface IMcpWriteRepository {
  // Signe un jeton d'accès MCP au nom du compte `userId`, valable `hours` heures. Aucun contrôle de droit ici : l'appelant a
  // déjà vérifié la session. Écrit la clé de signature (`jwks`) à la première signature.
  signAccessToken(userId: string, hours: number): Promise<McpSignedToken>
}
