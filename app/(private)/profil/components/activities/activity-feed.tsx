"use client"

import { Loader2Icon, SearchIcon } from "lucide-react"
import { useMemo } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ActivityFilter } from "@/features/audit/dto/schema"
import { cn } from "@/lib/utils"

import {
  useActivityFeed,
  type ActivityFilters,
} from "../../hooks/use-activities"
import {
  formatActivityAmount,
  formatActivityTime,
  groupActivitiesByDay,
} from "../../services/activities"
import { ACTIVITY_FILTER_OPTIONS, ACTIVITY_TYPE_META } from "./activity-meta"

const SKELETON_ROWS = 5

export function ActivityFeed({
  userId,
  filters,
  searchInput,
  onSearchInputChange,
  onTypeChange,
}: {
  userId: string
  // `filters.search` est la recherche temporisée ; `searchInput` ce que la personne tape.
  filters: ActivityFilters
  searchInput: string
  onSearchInputChange: (value: string) => void
  onTypeChange: (type: ActivityFilter) => void
}) {
  const feed = useActivityFeed(userId, filters)
  const items = useMemo(
    () => feed.data?.pages.flatMap((page) => page.items) ?? [],
    [feed.data]
  )
  const days = useMemo(() => groupActivitiesByDay(items), [items])
  const total = feed.data?.pages.at(-1)?.total ?? 0

  return (
    <section
      aria-label="Journal d'activité"
      className="flex flex-col rounded-2xl border border-lux-cream/12 bg-lux-surface-1"
    >
      <div className="flex flex-col gap-3 border-b border-lux-cream/12 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filtrer par catégorie"
          className="flex gap-2 overflow-x-auto pb-1 lg:pb-0"
        >
          {ACTIVITY_FILTER_OPTIONS.map((option) => {
            const active = filters.type === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => onTypeChange(option.value)}
                className={cn(
                  "h-8 shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-lux-gold/50",
                  active
                    ? "border-lux-gold/50 bg-lux-gold/16 text-lux-gold-soft"
                    : "border-lux-cream/12 text-lux-text-nav hover:bg-lux-surface-3 hover:text-lux-cream"
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
        <div className="relative lg:w-64">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-lux-text-dim"
          />
          <Input
            type="search"
            aria-label="Rechercher dans le journal"
            placeholder="Rechercher..."
            value={searchInput}
            onChange={(event) => onSearchInputChange(event.target.value)}
            className="h-9 rounded-md border-lux-cream/12 bg-lux-ink pl-9 text-lux-cream placeholder:text-lux-text-dim focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-lux-ink"
          />
        </div>
      </div>

      <div
        aria-busy={feed.isPending || feed.isPlaceholderData}
        className={cn(
          "flex flex-col gap-5 p-4 transition-opacity",
          feed.isPlaceholderData && "opacity-60"
        )}
      >
        {feed.isPending ? (
          <ul aria-hidden="true" className="flex flex-col gap-2">
            {Array.from({ length: SKELETON_ROWS }, (_, index) => (
              <li
                key={index}
                className="h-14 animate-pulse rounded-lg bg-lux-ink"
              />
            ))}
          </ul>
        ) : feed.isError ? (
          <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-sm text-lux-muted">
              Impossible de charger le journal d&apos;activité.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => feed.refetch()}
              className="h-9 rounded-md px-4"
            >
              Réessayer
            </Button>
          </div>
        ) : days.length === 0 ? (
          <p className="py-8 text-center text-sm text-lux-muted">
            Aucune activité ne correspond à ces filtres.
          </p>
        ) : (
          days.map((day) => (
            <section key={day.key} aria-label={day.label}>
              <h3 className="mb-2 text-[11px] font-semibold tracking-widest text-lux-text-dim uppercase">
                {day.label}
              </h3>
              <ul className="flex flex-col divide-y divide-lux-cream/8">
                {day.items.map((activity) => {
                  const { icon: Icon, business } =
                    ACTIVITY_TYPE_META[activity.type]
                  return (
                    <li
                      key={activity.id}
                      className="flex items-center gap-3 py-3"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-lg",
                          business
                            ? "bg-lux-gold/16 text-lux-gold"
                            : "bg-lux-cream/8 text-lux-text-nav"
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="truncate text-sm font-medium text-lux-cream">
                          {activity.title}
                        </p>
                        <p className="truncate text-xs text-lux-muted">
                          {activity.description}
                        </p>
                      </div>
                      {activity.amount ? (
                        <span className="hidden shrink-0 rounded-full bg-lux-gold/16 px-2.5 py-1 text-xs font-semibold text-lux-gold-soft sm:inline">
                          {formatActivityAmount(activity.amount)}
                        </span>
                      ) : null}
                      <time
                        dateTime={activity.occurredAt.toISOString()}
                        className="w-11 shrink-0 text-right text-xs text-lux-text-dim tabular-nums"
                      >
                        {formatActivityTime(activity.occurredAt)}
                      </time>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))
        )}
      </div>

      {feed.isSuccess && items.length > 0 ? (
        <div className="flex items-center justify-between gap-3 border-t border-lux-cream/12 px-4 py-3">
          <p aria-live="polite" className="text-xs text-lux-text-dim">
            {items.length}{" "}
            {items.length > 1 ? "activités affichées" : "activité affichée"} sur{" "}
            {total}
          </p>
          {feed.hasNextPage ? (
            <Button
              type="button"
              variant="outline"
              disabled={feed.isFetchingNextPage}
              onClick={() => feed.fetchNextPage()}
              className="h-9 rounded-md px-4"
            >
              {feed.isFetchingNextPage && (
                <Loader2Icon className="animate-spin" />
              )}
              Charger plus
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
