import { auth } from "@/lib/auth"

// RFC 9728 : les métadonnées de la ressource protégée (le serveur MCP). C'est le plugin `mcp` de Better Auth qui
// répond (`/.well-known/oauth-protected-resource` et sa variante suffixée par le chemin de la ressource) ; Next lui
// transmet la requête, cette adresse étant hors de `/api/auth`. Hors de `convention-api.md` (pas sous `app/api/`) :
// Better Auth gère lui-même ses erreurs, comme `app/api/auth/[...all]`.
export const GET = (request: Request) => auth.handler(request)
