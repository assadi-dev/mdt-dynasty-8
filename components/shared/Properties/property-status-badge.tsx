import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"
import { cn } from "@/lib/utils"

// L'état d'un bien, un seul, par priorité : hors ligne, puis indisponible, puis en ligne (maquette `dx49z`).
export type PropertyStatus = "offline" | "unavailable" | "online"

export const toStatus = ({
  isOnline,
  isAvailable,
}: Pick<Property, "isOnline" | "isAvailable">): PropertyStatus =>
  !isOnline ? "offline" : !isAvailable ? "unavailable" : "online"

// La couleur du point : or (en ligne), `lux-alert` (indisponible), `lux-muted` (hors ligne).
const DOT: Record<PropertyStatus, string> = {
  online: "bg-primary",
  unavailable: "bg-danger",
  offline: "bg-muted-foreground",
}

// La pastille posée sur la photo d'une carte : fond `lux-ink` à 80 %, rayon plein, un point de 6 px et l'état en
// 11 / 600. Le point seul ne dit rien aux technologies d'assistance : l'état est écrit en toutes lettres.
export function PropertyStatusBadge({
  property,
  className,
}: {
  property: Pick<Property, "isOnline" | "isAvailable">
  className?: string
}) {
  const status = toStatus(property)

  return (
    <span
      data-slot="property-status"
      className={cn(
        "inline-flex h-5 items-center gap-1.5 rounded-full bg-background/85 px-2 text-[10px] font-semibold text-foreground sm:h-[22px] sm:px-[9px] sm:text-[11px]",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", DOT[status])}
      />
      {PROPERTY.card.status[status]}
    </span>
  )
}
