"use client"

import { TriangleAlertIcon, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { LIST } from "@/constants/list"

const OUTLINE_GOLD =
  "h-9 rounded-md border-lux-gold/50 bg-transparent px-4 text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"

// Le chargement d'une liste a échoué : un message (`LIST.error`) et « Réessayer ». Un `alert` :
// les technologies d'assistance l'annoncent.
export function ListError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-2xl border border-lux-cream/12 bg-lux-surface-1 px-4 py-14 text-center"
    >
      <TriangleAlertIcon
        aria-hidden="true"
        className="size-6 text-lux-alert-soft"
      />
      <p className="text-sm text-lux-text-soft">{LIST.error.title}</p>
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        className={OUTLINE_GOLD}
      >
        {LIST.error.retry}
      </Button>
    </div>
  )
}

// Une liste sans élément : cadre en pointillés, icône, titre et description, et un bouton si
// l'appelant en propose un (« Effacer la recherche »). Un `children` se place sous eux (un lien
// plutôt qu'un bouton, par exemple). Les textes viennent de l'appelant.
export function ListEmpty({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  children,
  className,
}: {
  icon: LucideIcon
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  children?: React.ReactNode
  // Règle la taille du cadre : `h-full` (avec `flex flex-col justify-center`) le fait remplir la zone qui le porte.
  className?: string
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed border-lux-cream/20 bg-lux-surface-1 px-4 py-14",
        className
      )}
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <span
          aria-hidden="true"
          className="grid size-11 place-items-center rounded-full bg-lux-gold/16 text-lux-gold"
        >
          <Icon className="size-5" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-lux-cream">{title}</p>
          <p className="text-sm text-lux-muted">{description}</p>
        </div>
        {actionLabel && onAction ? (
          <Button
            type="button"
            variant="outline"
            onClick={onAction}
            className={OUTLINE_GOLD}
          >
            {actionLabel}
          </Button>
        ) : null}
        {children}
      </div>
    </div>
  )
}
