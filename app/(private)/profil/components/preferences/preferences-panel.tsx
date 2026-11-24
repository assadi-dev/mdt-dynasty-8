import { DeleteAccountCard } from "./delete-account-card"
import { InstallAppCard } from "./install-app-card"
import { McpTokenCard } from "./mcp-token-card"
import { SessionsCard } from "./sessions-card"
import { ThemeCard } from "./theme-card"

// Onglet « Préférences » : apparence de l'interface, installation de l'app, sessions ouvertes, jeton d'accès MCP,
// suppression du compte (toujours en dernier). Les cartes entrent en cascade avec le `Reveal` du
// panneau (cf. `ProfileTabs`).
export function PreferencesPanel({ isAdmin }: { isAdmin: boolean }) {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <ThemeCard />
      <InstallAppCard />
      <SessionsCard />
      <McpTokenCard />
      <DeleteAccountCard isAdmin={isAdmin} />
    </div>
  )
}
