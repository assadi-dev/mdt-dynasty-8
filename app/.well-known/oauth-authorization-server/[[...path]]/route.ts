import { oauthProviderAuthServerMetadata } from "@better-auth/oauth-provider"

import { auth } from "@/lib/auth"

// RFC 8414 : les métadonnées du serveur d'autorisation. L'émetteur est `/api/auth` (le `basePath` de Better Auth) :
// les clients MCP cherchent `/.well-known/oauth-authorization-server/api/auth`, que le segment optionnel accepte.
export const GET = oauthProviderAuthServerMetadata(auth)
