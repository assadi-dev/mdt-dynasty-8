import { randomUUID } from "node:crypto"

import { MCP_PERSONAL_TOKEN_CLIENT_ID } from "@/core/mcp"
import { auth, MCP_RESOURCE } from "@/lib/auth"

import type { IMcpWriteRepository } from "../entities/repository"

export const McpWriteRepositoriesImpl: IMcpWriteRepository = {
  // Signe un jeton comme ceux du serveur d'autorisation : mêmes clés (`jwks`), émetteur `…/api/auth` et audience la ressource MCP, que
  // `requireMcpAuth` vérifie. Le plugin jwt met sinon l'origine seule comme émetteur, que le serveur refuserait. `jti` identifie le jeton.
  async signAccessToken(userId, hours) {
    const { token } = await auth.api.signJWT({
      body: {
        payload: {
          sub: userId,
          azp: MCP_PERSONAL_TOKEN_CLIENT_ID,
          scope: "openid",
          jti: randomUUID(),
        },
        overrideOptions: {
          jwt: {
            audience: MCP_RESOURCE,
            issuer: (await auth.$context).baseURL,
            expirationTime: `${hours}h`,
          },
        },
      },
    })
    // La fin de validité est celle que le jeton porte (`exp`, en secondes), pas une horloge recalculée à côté.
    const claims = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString()
    ) as { exp: number }
    return {
      token,
      expiresAt: new Date(claims.exp * 1000),
      resource: MCP_RESOURCE,
    }
  },
}
