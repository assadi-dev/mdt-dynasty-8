import { inferAdditionalFields } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"

import type { auth } from "./auth"

// Client navigateur : connexion, déconnexion, changement de mot de passe, useSession.
// Les droits ne se vérifient jamais ici, uniquement dans les services métier.
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>()],
})
