import { cn } from "cn"

// Les champs des filtres du catalogue public : 44 px de haut, rayon 6, le texte en Jost normal (maquette `WMevK`), posés sur
// les briques partagées des barres d'outils (`SearchField`, `MenuSelect`, 38 px et rayon 10 par défaut). Communs à la
// Galerie de l'accueil, au panneau de `/properties` et à celui de `/decorators`.
export const FILTER_INPUT_CLASS = "h-11 rounded-md"
export const FILTER_SELECT_CLASS =
  "w-full rounded-md pl-3.5 font-lux-body font-normal data-[size=default]:h-11"

// Un champ de filtre et, si `label` est donné, son intitulé visible au-dessus (le panneau du catalogue). L'intitulé est
// caché aux technologies d'assistance : le champ porte déjà le même nom (`aria-label`), il serait lu deux fois.
export function FilterField({
  label,
  className,
  children,
}: {
  label?: string
  className?: string
  children: React.ReactNode
}) {
  if (!label) return <>{children}</>
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <span
        aria-hidden
        className="font-lux-body text-[10.5px] tracking-[0.18em] text-lux-text-dim uppercase"
      >
        {label}
      </span>
      {children}
    </div>
  )
}
