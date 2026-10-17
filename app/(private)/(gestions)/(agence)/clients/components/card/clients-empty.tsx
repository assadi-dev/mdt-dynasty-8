import { SearchXIcon, UsersIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CLIENT } from "@/constants/client"

// La liste n'a aucune carte : soit aucun client n'existe encore, soit la recherche n'en laisse
// aucun (avec de quoi l'effacer).
export function ClientsEmpty({
  isSearching,
  onReset,
}: {
  isSearching: boolean
  onReset: () => void
}) {
  const Icon = isSearching ? SearchXIcon : UsersIcon

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span
        aria-hidden="true"
        className="grid size-11 place-items-center rounded-full bg-lux-gold/16 text-lux-gold"
      >
        <Icon className="size-5" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-lux-cream">
          {isSearching ? CLIENT.empty.searchTitle : CLIENT.empty.title}
        </p>
        <p className="text-sm text-lux-muted">
          {isSearching
            ? CLIENT.empty.searchDescription
            : CLIENT.empty.description}
        </p>
      </div>
      {isSearching ? (
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          className="h-9 rounded-md border-lux-gold/50 bg-transparent px-4 text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
        >
          {CLIENT.search.reset}
        </Button>
      ) : null}
    </div>
  )
}
