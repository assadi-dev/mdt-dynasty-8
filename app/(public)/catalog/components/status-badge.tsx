import { cn } from "cn"

import { CATALOG } from "@/constants/catalog"
import type { GalleryProperty } from "@/features/gallery/dto/schema"

type StatusBadgeProps = {
  status: GalleryProperty["status"]
  className?: string
}

// L'état d'un bien posé sur sa photo (maquette `WMevK`), en deux états visuels : verre or avec un point fixe pour un bien
// disponible, verre rouge avec un point qui pulse pour un bien réservé ou loué (la photo passe alors en noir et blanc,
// cf. `PropertyGalleryCard`). Le texte est saisi en casse normale et passé en majuscules par CSS : un lecteur d'écran
// ne l'épelle pas (cf. maquette/design-tokens-v4.md wCrk0 §3). Le pulse est coupé en mouvement réduit (`globals.css`).
export function StatusBadge({ status, className }: StatusBadgeProps) {
  const available = status === "available"

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-lux-body text-[9px] text-lux-cream uppercase backdrop-blur-[6px]",
        available
          ? "gap-1.75 border-lux-gold/50 bg-lux-ink/65 px-3.25 py-1.75 font-medium tracking-[1.4px]"
          : "gap-2 border-lux-alert-soft/45 bg-lux-alert-strong/77 px-3.5 py-1.5 font-semibold tracking-[1.6px] text-lux-alert-text",
        className
      )}
    >
      {available ? (
        <span aria-hidden className="size-1.25 rounded-full bg-lux-gold" />
      ) : (
        <span
          aria-hidden
          className="grid size-3.5 place-items-center rounded-full bg-lux-alert/20"
        >
          <span className="size-1.5 animate-lux-pulse-dot rounded-full bg-lux-alert shadow-lux-alert-glow" />
        </span>
      )}
      {CATALOG.status[status]}
    </span>
  )
}
