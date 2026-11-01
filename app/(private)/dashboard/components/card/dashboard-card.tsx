"use client"

import { motion, type HTMLMotionProps } from "motion/react"

import { Button } from "@/components/ui/button"
import { LIST } from "@/constants/list"
import { cn } from "@/lib/utils"

// La coque des cartes des rangées 2 et 3 (maquette : fond `surface-1`, bordure crème /12, coins 12, marge 20).
export function DashboardCard({
  className,
  ...props
}: HTMLMotionProps<"section">) {
  return (
    <motion.section
      className={cn(
        "flex h-full min-w-0 flex-col gap-[18px] rounded-xl border border-lux-cream/12 bg-lux-surface-1 p-5",
        className
      )}
      {...props}
    />
  )
}

// L'en-tête d'une carte : le titre (15 px) et, dessous, sa précision.
export function CardHeading({
  id,
  title,
  subtitle,
  className,
}: {
  id: string
  title: string
  subtitle?: string
  className?: string
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-[3px]", className)}>
      <h2
        id={id}
        className="truncate text-[15px] leading-[18px] font-semibold text-lux-cream"
      >
        {title}
      </h2>
      {subtitle && (
        <p className="text-xs leading-[15px] text-lux-muted">{subtitle}</p>
      )}
    </div>
  )
}

// L'erreur de chargement d'une carte, avec « Réessayer » (le texte vient de `constants/list.ts`).
export function CardError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-1 flex-col items-start justify-center gap-2"
    >
      <p className="text-sm text-lux-text-soft">{LIST.error.title}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRetry}
        className="border-lux-gold/50 bg-transparent text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
      >
        {LIST.error.retry}
      </Button>
    </div>
  )
}

// Une zone à hauteur fixe qui montre `visibleRows` lignes de `rowHeight` px séparées de `gap` px, et défile au-delà
// (le classement et les dernières opérations gardent leur place quel que soit le nombre de lignes). Au clavier, la
// zone prend le focus dès qu'elle défile, pour qu'on puisse la parcourir aux flèches.
export function ScrollableRows({
  rowHeight,
  gap,
  visibleRows,
  scrolls,
  labelledBy,
  className,
  children,
}: {
  rowHeight: number
  gap: number
  visibleRows: number
  // Il y a plus de lignes que la zone n'en montre.
  scrolls: boolean
  // L'identifiant du titre de la carte, qui nomme la zone quand elle prend le focus.
  labelledBy: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      role={scrolls ? "group" : undefined}
      aria-labelledby={scrolls ? labelledBy : undefined}
      tabIndex={scrolls ? 0 : undefined}
      style={{ height: visibleRows * rowHeight + (visibleRows - 1) * gap }}
      className={cn(
        "-mr-2 flex [scrollbar-width:thin] [scrollbar-color:color-mix(in_oklab,var(--color-lux-cream)_25%,transparent)_transparent] flex-col overflow-y-auto overscroll-contain pr-2 focus-visible:shadow-lux-focus focus-visible:outline-none",
        className
      )}
    >
      {children}
    </div>
  )
}
