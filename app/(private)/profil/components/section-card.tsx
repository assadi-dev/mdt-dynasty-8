import type { LucideIcon } from "lucide-react"

import { RevealItem } from "@/components/shared/Motion/reveal"
import { cn } from "@/lib/utils"

// Carte de section de la page : pastille d'icône or, titre, description, puis le contenu.
// Elle entre dans la cascade du panneau d'onglet qui la porte (`Reveal`).
export function SectionCard({
  icon: Icon,
  title,
  description,
  className,
  children,
}: {
  icon: LucideIcon
  title: string
  description?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <RevealItem
      as="section"
      aria-label={title}
      className={cn(
        "flex flex-col gap-6 rounded-2xl border border-lux-cream/12 bg-lux-surface-1 p-5 md:p-6",
        className
      )}
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-lg bg-lux-gold/16 text-lux-gold"
        >
          <Icon className="size-[18px]" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-base font-semibold text-lux-cream">{title}</h2>
          {description ? (
            <p className="text-sm text-lux-muted">{description}</p>
          ) : null}
        </div>
      </header>
      {children}
    </RevealItem>
  )
}
