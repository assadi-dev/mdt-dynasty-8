import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"
import { cn } from "@/lib/utils"

import { toInitials } from "../../services/clients.utils"

// Médaillon d'initiales de 52 px : un client n'a pas de photo. Or plein pour un client actif,
// gris éteint pour un client décédé.
export function ClientAvatar({ client }: { client: Client }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-[52px] shrink-0 place-items-center rounded-full text-base font-semibold",
        client.isDead
          ? "bg-lux-cream/12 text-lux-muted"
          : "bg-lux-gold text-lux-ink"
      )}
    >
      {toInitials(client)}
    </span>
  )
}

// « • Actif » en or sur fond or léger ; « • Décédé » en pastille contourée, sans fond.
export function StatusBadge({ isDead }: { isDead: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-[5px] rounded-full border px-2 py-[3px] text-[10.5px] leading-none font-semibold",
        isDead
          ? "border-lux-cream/12 text-lux-muted"
          : "border-transparent bg-lux-gold/16 text-lux-gold"
      )}
    >
      <span aria-hidden="true" className="size-[5px] rounded-full bg-current" />
      {isDead ? CLIENT.status.dead : CLIENT.status.alive}
    </span>
  )
}
