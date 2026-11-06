import { cn } from "cn"

// Une zone qui défile **dans sa carte** quand elle dépasse la hauteur laissée (dès `lg`, où la page tient dans l'écran) :
// mince et discrète. Le `-m-1 p-1` laisse la place au halo du glisser-déposer (Swapy), que `overflow` rognerait.
export const SCROLL_AREA =
  "lg:-m-1 lg:min-h-0 lg:overflow-y-auto lg:p-1 [scrollbar-width:thin] [scrollbar-color:color-mix(in_oklab,var(--color-lux-cream)_25%,transparent)_transparent]"

// Une barre de progression en segments (5 pour les catégories ou les biens d'exception, 10 pour les biens d'une
// catégorie). Décorative : le compteur à côté dit la même chose, et `label` la décrit aux technologies d'assistance.
// `pending` : des segments de plus, en or clair, pour ce qui va s'ajouter.
export function SegmentBar({
  total,
  filled,
  pending = 0,
  label,
  className,
}: {
  total: number
  filled: number
  pending?: number
  label: string
  className?: string
}) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cn("flex items-center gap-[3px]", className)}
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn(
            "h-1 flex-1 rounded-[2px]",
            index < filled
              ? "bg-lux-gold"
              : index < filled + pending
                ? "bg-lux-gold-soft"
                : "bg-lux-cream/12"
          )}
        />
      ))}
    </span>
  )
}
