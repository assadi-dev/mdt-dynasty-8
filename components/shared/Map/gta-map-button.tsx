"use client"

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

// Un bouton posé sur la carte (maquette : 34 px, fond `lux-ink` translucide, rayon 9) : une icône
// seule, son nom dans une infobulle au survol et au focus, et comme nom accessible. Désactivé, il est
// grisé et ignore le clic, mais garde son infobulle (`aria-disabled` : un `disabled` natif ne
// recevrait plus le survol).
//
//   <GtaMapButton label="Zoomer" onClick={zoomIn}><PlusIcon /></GtaMapButton>
export function GtaMapButton({
  label,
  onClick,
  disabled,
  side = "left",
  className,
  children,
  ...props
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  // Où s'ouvre l'infobulle : à gauche par défaut (les boutons sont au bord droit de la carte).
  side?: "left" | "right" | "top" | "bottom"
  className?: string
  children: React.ReactNode
  "aria-haspopup"?: "dialog"
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        aria-label={label}
        aria-disabled={disabled || undefined}
        onClick={() => {
          if (!disabled) onClick()
        }}
        className={cn(
          "grid size-[34px] place-items-center rounded-[9px] border border-foreground/18 bg-background/85 text-foreground transition-colors outline-none hover:bg-background focus-visible:shadow-lux-focus aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-background/85 [&_svg]:size-3.75",
          className
        )}
        {...props}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  )
}
