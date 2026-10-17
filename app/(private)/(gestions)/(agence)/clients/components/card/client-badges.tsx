import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"
import { cn } from "@/lib/utils"

import { toInitials } from "../../services/clients.utils"

// Médaillon d'initiales : un client n'a pas de photo. Éteint pour un client décédé.
export function ClientAvatar({
  client,
  className,
}: {
  client: Client
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-12 shrink-0 place-items-center rounded-full text-base font-semibold",
        client.isDead
          ? "bg-lux-cream/8 text-lux-text-dim"
          : "bg-lux-gold/16 text-lux-gold",
        className
      )}
    >
      {toInitials(client)}
    </span>
  )
}

export function GenderBadge({ gender }: { gender: Client["gender"] }) {
  return (
    <span className="inline-flex items-center rounded-full border border-lux-cream/12 bg-lux-cream/8 px-2.5 py-0.5 text-xs font-medium text-lux-text-soft">
      {CLIENT.gender[gender]}
    </span>
  )
}

export function StatusBadge({ isDead }: { isDead: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        isDead
          ? "bg-lux-alert-strong/16 text-lux-alert-soft"
          : "bg-lux-gold/12 text-lux-gold-soft"
      )}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-current opacity-80"
      />
      {isDead ? CLIENT.status.dead : CLIENT.status.alive}
    </span>
  )
}
