"use client"

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { LIST } from "@/constants/list"
import { cn } from "@/lib/utils"

const NAV_BUTTON =
  "size-8 rounded-lg border-foreground/12 bg-card text-foreground hover:bg-foreground/8 dark:border-foreground/12 dark:bg-card dark:hover:bg-foreground/8"

// Pied d'une liste paginée côté serveur (maquette BO V4) : à gauche « Éléments par page » et son
// choix, à droite « Page 1 sur 45 » et quatre boutons (première, précédente, suivante, dernière).
// `page` compte à partir de 1. Contrôlé : la page et sa taille vivent dans l'URL de la liste.
export function Pagination({
  page,
  pageCount,
  pageSize,
  pageSizeOptions,
  onPageChange,
  onPageSizeChange,
  className,
}: {
  page: number
  pageCount: number
  pageSize: number
  pageSizeOptions: readonly number[]
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  className?: string
}) {
  const { pagination } = LIST
  const lastPage = Math.max(pageCount, 1)
  const items = pageSizeOptions.map((size) => ({
    value: String(size),
    label: String(size),
  }))

  return (
    <nav
      aria-label={pagination.label}
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-muted-foreground",
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        <span>{pagination.perPage}</span>
        <Select
          items={items}
          value={String(pageSize)}
          onValueChange={(value) => value && onPageSizeChange(Number(value))}
        >
          <SelectTrigger
            aria-label={pagination.perPageLabel}
            size="sm"
            className="h-[27px] gap-2 rounded-lg border-foreground/12 bg-card px-2.5 text-[12.5px] font-semibold text-foreground dark:bg-card dark:hover:bg-surface-warm"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            alignItemWithTrigger={false}
            className="ring-foreground/12"
          >
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-4">
        <span className="tabular-nums">
          {pagination.page} {page} {pagination.of} {lastPage}
        </span>
        <div className="flex gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={pagination.first}
            disabled={page <= 1}
            onClick={() => onPageChange(1)}
            className={NAV_BUTTON}
          >
            <ChevronsLeftIcon />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={pagination.previous}
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={NAV_BUTTON}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={pagination.next}
            disabled={page >= lastPage}
            onClick={() => onPageChange(page + 1)}
            className={NAV_BUTTON}
          >
            <ChevronRightIcon />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={pagination.last}
            disabled={page >= lastPage}
            onClick={() => onPageChange(lastPage)}
            className={NAV_BUTTON}
          >
            <ChevronsRightIcon />
          </Button>
        </div>
      </div>
    </nav>
  )
}
