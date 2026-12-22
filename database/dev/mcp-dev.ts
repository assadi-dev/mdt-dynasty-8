// Outils de développement du serveur MCP (`pnpm mcp:dev-client`, `pnpm mcp:dev-token`) : constantes communes et garde.
import { ENV } from "@/core/env"

// Ces deux valeurs sont reprises par la commande `claude mcp add` de `decisions/serveur-mcp.md` (« Essayer en local ») :
// les changer ici, c'est les changer là-bas.
export const MCP_DEV_CLIENT_ID = "dynasty8-dev-claude-code"
export const MCP_DEV_CALLBACK_PORT = 8765

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"])

// Un client sans secret et un jeton fabriqué à la main ne doivent jamais toucher une base partagée : on lit la base
// visée dans `DATABASE_URL` et on refuse tout ce qui n'est pas `localhost`.
export function assertLocalDatabase() {
  const host = new URL(ENV.DATABASE_URL).hostname
  if (ENV.NODE_ENV === "production" || !LOCAL_HOSTS.has(host)) {
    throw new Error(
      `Refusé : la base visée (${host}) n'est pas locale. Cet outil de développement ne tourne que sur localhost.`
    )
  }
}
