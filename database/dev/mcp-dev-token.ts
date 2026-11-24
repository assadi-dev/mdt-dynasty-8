// Jeton d'accès de développement du serveur MCP, au nom d'un compte existant, sans passer par le navigateur :
// `pnpm -s mcp:dev-token prenom.nom@dynasty8.us [minutes]` (60 minutes par défaut, 24 h au plus). Sert à essayer les outils dans un
// client MCP (en-tête `Authorization: Bearer …`) ; le parcours OAuth réel, lui, se teste par `pnpm mcp:dev-client`.
// Le jeton est signé comme ceux du serveur d'autorisation (mêmes clés, émetteur et audience) et vérifié par `requireMcpAuth` ;
// les droits restent ceux du rôle du compte. Seul le jeton va sur la sortie standard (`export T=$(pnpm -s mcp:dev-token …)`),
// le reste sur la sortie d'erreur. Refusé hors d'une base locale.
import { eq } from "drizzle-orm"

import { db } from "@/db"
import { roles, user } from "@/db/schemas"
import { auth, MCP_RESOURCE } from "@/lib/auth"

import { assertLocalDatabase, MCP_DEV_CLIENT_ID } from "./mcp-dev"

const DEFAULT_MINUTES = 60
const MAX_MINUTES = 24 * 60

async function main() {
  assertLocalDatabase()

  const [rawEmail, rawMinutes] = process.argv.slice(2)
  if (!rawEmail) {
    throw new Error("Usage : pnpm -s mcp:dev-token <email> [minutes]")
  }
  const minutes = rawMinutes ? Number(rawMinutes) : DEFAULT_MINUTES
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_MINUTES) {
    throw new Error(`Durée invalide : un entier de 1 à ${MAX_MINUTES} minutes.`)
  }

  const [account] = await db
    .select({
      id: user.id,
      archivedAt: user.archivedAt,
      roleName: roles.name,
    })
    .from(user)
    .leftJoin(roles, eq(roles.id, user.roleId))
    .where(eq(user.email, rawEmail.trim().toLowerCase()))
    .limit(1)
  if (!account) throw new Error("Aucun compte avec cet email.")
  if (account.archivedAt) throw new Error("Ce compte est archivé.")

  const { token } = await auth.api.signJWT({
    body: {
      payload: {
        sub: account.id,
        azp: MCP_DEV_CLIENT_ID,
        scope: "openid profile email",
      },
      overrideOptions: {
        jwt: {
          audience: MCP_RESOURCE,
          // L'émetteur du serveur d'autorisation (`…/api/auth`), que `requireMcpAuth` exige ; le plugin jwt met sinon l'origine seule.
          issuer: (await auth.$context).baseURL,
          expirationTime: `${minutes}m`,
        },
      },
    },
  })

  console.error(
    `Jeton pour un compte « ${account.roleName ?? "sans rôle"} », valable ${minutes} min.`
  )
  console.log(token)
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => db.$client.end())
