import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

type ArrowButtonProps = {
  icon: LucideIcon
  label: string
  onClick?: () => void
  size?: "sm" | "lg"
  className?: string
}

// Bouton rond or, bordure en alpha : retour en haut du pied de page (`sm`, 34px), et plus
// tard les flèches prev/next de la Galerie et des Décorateurs (cf.
// maquette/decisions/accueil-catalogue.md §5). Le CTA à anneaux du Hero ne le réutilise pas
// (un seul bouton dans la composition, pas un bouton imbriqué dans un autre).
export function ArrowButton({
  icon: Icon,
  label,
  onClick,
  size = "sm",
  className,
}: ArrowButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "inline-flex items-center justify-center rounded-full border border-lux-gold/40 bg-lux-gold/8 text-lux-gold-soft transition-colors hover:bg-lux-gold/16 focus-visible:shadow-lux-focus focus-visible:outline-none",
        size === "lg" ? "size-14 shadow-lux-gold" : "size-8.5",
        className
      )}
    >
      <Icon className={size === "lg" ? "size-5" : "size-4"} />
    </button>
  )
}
