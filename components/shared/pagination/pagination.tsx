"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { LIST } from "@/constants/list"
import { cn } from "@/lib/utils"

const PAGE_BUTTON =
  "size-8 rounded-md border-lux-cream/12 bg-transparent text-lux-cream hover:bg-lux-cream/8 dark:border-lux-cream/12 dark:bg-transparent dark:hover:bg-lux-cream/8"

// Pied d'une liste paginée côté serveur : « 1–12 sur 37 », « Page 1 sur 4 » et les boutons
// précédent / suivant. `page` compte à partir de 1 ; `total` est le nombre d'éléments du serveur,
// pas celui des éléments affichés. Contrôlé : la page vit dans l'URL de la liste.
export function Pagination({
  page,
  pageSize,
  total,
  pageCount,
  onPageChange,
  className,
}: {
  page: number
  pageSize: number
  total: number
  pageCount: number
  onPageChange: (page: number) => void
  className?: string
}) {
  const { pagination } = LIST
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1
  const last = Math.min(total, page * pageSize)

  return (
    <nav
      aria-label={pagination.label}
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        className
      )}
    >
      <p className="text-sm text-lux-muted tabular-nums">
        {first}–{last} {pagination.range} {total}
      </p>
      <div className="flex items-center gap-3">
        <p className="text-sm text-lux-muted tabular-nums">
          {pagination.page} {page} {pagination.of} {Math.max(pageCount, 1)}
        </p>
        <div className="flex gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={pagination.previous}
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={PAGE_BUTTON}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={pagination.next}
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
            className={PAGE_BUTTON}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>
    </nav>
  )
}
