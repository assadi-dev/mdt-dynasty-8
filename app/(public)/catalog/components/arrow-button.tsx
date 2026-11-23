import type { LucideIcon } from "lucide-react"
import { cn } from "cn"

type ArrowButtonProps = {
  icon: LucideIcon
  label: string
  onClick?: () => void
  // `sm` : 34 px (retour en haut du pied de page) ; `md` : 46 px (les flèches du carrousel des décorateurs) ; `lg` : 56 px.
  size?: "sm" | "md" | "lg"
  // Désactivé (début ou fin du carrousel) : le rond s'éteint, sans bordure or ni survol.
  disabled?: boolean
  className?: string
}

const SIZES = {
  sm: { button: "size-8.5", icon: "size-4" },
  md: { button: "size-11.5", icon: "size-4.5" },
  lg: { button: "size-14 shadow-lux-gold", icon: "size-5" },
} as const

// Bouton rond or, bordure en alpha : retour en haut du pied de page (`sm`, 34px), flèches précédent / suivant
// des Décorateurs (`md`, 46px) et, plus tard, de la Galerie (cf. maquette/decisions/accueil-catalogue.md §5). Le CTA à
// anneaux du Hero ne le réutilise pas (un seul bouton dans la composition, pas un bouton imbriqué dans un autre).
export function ArrowButton({
  icon: Icon,
  label,
  onClick,
  size = "sm",
  disabled = false,
  className,
}: ArrowButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "inline-flex items-center justify-center rounded-full border transition-colors focus-visible:shadow-lux-focus focus-visible:outline-none",
        disabled
          ? "cursor-default border-foreground/12 bg-transparent text-disabled"
          : "border-tint/40 bg-tint/8 text-gold-soft hover:bg-tint/16 dynasty:border-primary dynasty:bg-primary dynasty:text-primary-foreground dynasty:hover:bg-primary-soft",
        SIZES[size].button,
        className
      )}
    >
      <Icon aria-hidden className={SIZES[size].icon} />
    </button>
  )
}
