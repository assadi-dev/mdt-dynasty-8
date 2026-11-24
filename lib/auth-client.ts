import { oauthProviderClient } from "@better-auth/oauth-provider/client"
import { inferAdditionalFields } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"

import type { auth } from "./auth"

// Client navigateur : connexion, déconnexion, changement de mot de passe, useSession.
// Les droits ne se vérifient jamais ici, uniquement dans les services métier.
// `oauthProviderClient` : quand la page de connexion ou d'autorisation est ouverte par un assistant IA (MCP),
// il joint la requête OAuth signée à chaque appel et renvoie le navigateur à l'étape suivante.
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>(), oauthProviderClient()],
})
