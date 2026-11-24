// Ce que le serveur MCP lit du jeton d'accès OAuth que `requireMcpAuth` vient de vérifier (signature, émetteur,
// audience, expiration) : seul `sub` sert, l'identifiant du compte Better Auth qui a autorisé l'assistant.
export type McpAccessTokenClaims = { sub?: string }
