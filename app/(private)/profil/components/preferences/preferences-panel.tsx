import { DeleteAccountCard } from "./delete-account-card"
import { SessionsCard } from "./sessions-card"
import { ThemeCard } from "./theme-card"

// Onglet « Préférences » : apparence de l'interface, sessions ouvertes, suppression du
// compte. Les cartes entrent en cascade avec le `Reveal` du panneau (cf. `ProfileTabs`).
export function PreferencesPanel({ isAdmin }: { isAdmin: boolean }) {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <ThemeCard />
      <SessionsCard />
      <DeleteAccountCard isAdmin={isAdmin} />
    </div>
  )
}
