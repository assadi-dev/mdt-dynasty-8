import { oauthProviderOpenIdConfigMetadata } from "@better-auth/oauth-provider"

import { auth } from "@/lib/auth"

// OpenID Connect Discovery : repli des clients MCP qui ne trouvent pas les métadonnées RFC 8414.
export const GET = oauthProviderOpenIdConfigMetadata(auth)
