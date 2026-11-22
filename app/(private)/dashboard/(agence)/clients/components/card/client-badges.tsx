import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"
import { cn } from "@/lib/utils"
import { toInitials } from "@/lib/full-name"

// Médaillon d'initiales : un client n'a pas de photo. Or plein pour un client actif, gris éteint
// pour un client décédé. 52 px sur une carte de la liste, 96 px (`xl`) sur sa fiche.
const AVATAR_SIZE = {
  md: "size-[52px] text-base font-semibold",
  xl: "size-24 text-[30px] font-bold",
}

export function ClientAvatar({
  client,
  size = "md",
}: {
  client: Client
  size?: keyof typeof AVATAR_SIZE
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full",
        AVATAR_SIZE[size],
        client.isDead
          ? "bg-foreground/12 text-muted-foreground"
          : "bg-primary text-primary-foreground"
      )}
    >
      {toInitials(client)}
    </span>
  )
}

// « • Actif » en or sur fond or léger ; « • Décédé » en pastille contourée, sans fond. Plus grande
// (`lg`) sur la carte profil de la fiche.
const BADGE_SIZE = {
  sm: { badge: "gap-[5px] px-2 py-[3px] text-[10.5px]", dot: "size-[5px]" },
  lg: { badge: "gap-1.5 px-2.5 py-1 text-xs", dot: "size-1.5" },
}

export function StatusBadge({
  isDead,
  size = "sm",
}: {
  isDead: boolean
  size?: keyof typeof BADGE_SIZE
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border leading-none font-semibold",
        BADGE_SIZE[size].badge,
        isDead
          ? "border-foreground/12 text-muted-foreground"
          : "border-transparent bg-primary/16 text-gold"
      )}
    >
      <span
        aria-hidden="true"
        className={cn("rounded-full bg-current", BADGE_SIZE[size].dot)}
      />
      {isDead ? CLIENT.status.dead : CLIENT.status.alive}
    </span>
  )
}
