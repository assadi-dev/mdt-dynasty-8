import { cn } from "cn"
import type { LucideIcon } from "lucide-react"

type AttributePillProps = {
  icon: LucideIcon
  children: React.ReactNode
  // Attribut absent du bien (« Non meublé ») : la pastille reste, grisée.
  muted?: boolean
  className?: string
}

// Pastille d'un attribut du bien (Meublé, Coffre 350 kg) posée sur une photo : verre or, icône Lucide et
// libellé Jost. Réutilisée par la carte vedette de la Sélection ; les cartes de la Galerie et la fiche bien
// la reprendront (cf. maquette/decisions/accueil-catalogue.md §5).
export function AttributePill({
  icon: Icon,
  children,
  muted = false,
  className,
}: AttributePillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 font-lux-body text-[12.5px] font-medium tracking-[0.03em]",
        muted
          ? "border-foreground/12 bg-foreground/8 text-meta"
          : "border-primary/30 bg-primary/12 text-foreground",
        className
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "size-3.75 shrink-0",
          muted ? "text-disabled" : "text-gold-soft"
        )}
      />
      {children}
    </span>
  )
}
