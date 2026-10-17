import { SearchXIcon, UsersIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CLIENT } from "@/constants/client"

// La liste n'a aucune ligne : soit aucun client n'existe encore, soit les filtres n'en laissent
// aucun (avec de quoi les réinitialiser).
export function ClientsEmpty({
  isFiltered,
  onReset,
}: {
  isFiltered: boolean
  onReset: () => void
}) {
  const Icon = isFiltered ? SearchXIcon : UsersIcon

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
          {isFiltered ? CLIENT.empty.filteredTitle : CLIENT.empty.title}
        </p>
        <p className="text-sm text-lux-muted">
          {isFiltered
            ? CLIENT.empty.filteredDescription
            : CLIENT.empty.description}
        </p>
      </div>
      {isFiltered ? (
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          className="h-9 rounded-md border-lux-gold/50 bg-transparent px-4 text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
        >
          {CLIENT.filter.reset}
        </Button>
      ) : null}
    </div>
  )
}
