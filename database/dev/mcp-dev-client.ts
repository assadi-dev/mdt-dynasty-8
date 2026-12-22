// Client OAuth de développement du serveur MCP : pour rejouer le parcours OAuth avec Claude Code contre
// `http://localhost:3000/api/mcp` (`claude mcp add --client-id … --callback-port …` ; `.mcp.json` ne le porte plus,
// cf. `decisions/serveur-mcp.md`). Idempotent : crée ou met à jour le client et sa liaison à la ressource MCP. Un vrai client (Claude, ChatGPT) s'enregistre lui-même par son adresse (CIMD) ; celui-ci
// n'existe que pour l'essai local, donc **refusé hors d'une base locale**. Lancer avec `pnpm mcp:dev-client` (charge `.env`).
import { randomUUID } from "node:crypto"

import { db } from "@/db"
import { oauthClient, oauthClientResource, oauthResource } from "@/db/schemas"
import { MCP_RESOURCE } from "@/lib/auth"

import {
  assertLocalDatabase,
  MCP_DEV_CALLBACK_PORT,
  MCP_DEV_CLIENT_ID,
} from "./mcp-dev"

async function main() {
  assertLocalDatabase()
  const now = new Date()
  const redirectUris = [
    `http://localhost:${MCP_DEV_CALLBACK_PORT}/callback`,
    `http://127.0.0.1:${MCP_DEV_CALLBACK_PORT}/callback`,
  ]
  const values = {
    name: "Claude Code (développement)",
    redirectUris,
    scopes: ["openid", "profile", "email", "offline_access"],
    // Client public : pas de secret, PKCE obligatoire.
    tokenEndpointAuthMethod: "none",
    grantTypes: ["authorization_code", "refresh_token"],
    responseTypes: ["code"],
    requirePKCE: true,
    skipConsent: false,
    disabled: false,
    updatedAt: now,
  }

  await db
    .insert(oauthClient)
    .values({
      id: randomUUID(),
      clientId: MCP_DEV_CLIENT_ID,
      createdAt: now,
      ...values,
    })
    .onConflictDoUpdate({ target: oauthClient.clientId, set: values })

  // La ressource est créée par le serveur à sa première requête ; sans elle, la liaison n'a rien à viser.
  await db
    .insert(oauthResource)
    .values({
      id: randomUUID(),
      identifier: MCP_RESOURCE,
      name: MCP_RESOURCE,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({ target: oauthResource.identifier })
  await db
    .insert(oauthClientResource)
    .values({
      id: randomUUID(),
      clientId: MCP_DEV_CLIENT_ID,
      resourceId: MCP_RESOURCE,
      createdAt: now,
    })
    .onConflictDoNothing()

  console.log(`Client de développement prêt : ${MCP_DEV_CLIENT_ID}`)
  console.log(`Ressource liée : ${MCP_RESOURCE}`)
  console.log(`Redirections acceptées : ${redirectUris.join(", ")}`)
  console.log(
    `Ajouter le serveur : claude mcp add --transport http --client-id ${MCP_DEV_CLIENT_ID} --callback-port ${MCP_DEV_CALLBACK_PORT} dynasty8-oauth ${MCP_RESOURCE}`
  )
  console.log(
    "Puis dans Claude Code : /mcp, choisir « dynasty8-oauth » et s'authentifier (le serveur de dev doit tourner)."
  )
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => db.$client.end())
