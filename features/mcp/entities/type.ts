// Ce que le serveur MCP lit du jeton d'accès OAuth que `requireMcpAuth` vient de vérifier (signature, émetteur,
// audience, expiration) : seul `sub` sert, l'identifiant du compte Better Auth qui a autorisé l'assistant.
export type McpAccessTokenClaims = { sub?: string }

// La porte des outils qui écrivent : lève ForbiddenError sans `mcp:write`. `services.ts`, seule couche qui vérifie les
// permissions, la donne à chaque outil d'écriture, qui l'appelle avant tout.
export type McpWriteAccess = () => Promise<unknown>
