import { cn } from "cn"

type EyebrowProps = {
  children: React.ReactNode
  rule?: "left" | "both"
  className?: string
}

// Filet(s) or + libellé Jost 11px : texte saisi normalement, `uppercase` posé en CSS (un
// lecteur d'écran épellerait un texte tapé en majuscules, cf. maquette/design-tokens-v4.md
// wCrk0 §3/§8). Partagé par le Hero et le pied de page aujourd'hui ; Sélection, Galerie et
// Décorateurs le réutiliseront (variante `rule="left"`, un seul filet).
export function Eyebrow({ children, rule = "left", className }: EyebrowProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span aria-hidden className="h-px w-11 bg-lux-gold/50" />
      <span className="font-lux-body text-[11px] tracking-[0.32em] text-lux-gold-soft uppercase">
        {children}
      </span>
      {rule === "both" && <span aria-hidden className="h-px w-11 bg-lux-gold/50" />}
    </div>
  )
}
