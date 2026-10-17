"use client"

import { useState } from "react"

import { RevealItem } from "@/components/shared/Motion/reveal"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type {
  ActivityFilter,
  ActivityPeriod,
} from "@/features/audit/dto/schema"

import { useDebouncedValue } from "../../hooks/use-debounced-value"
import { ActivityFeed } from "./activity-feed"
import { ActivityKpis } from "./activity-kpis"
import { ACTIVITY_PERIOD_OPTIONS } from "./activity-meta"

const SEARCH_DEBOUNCE_MS = 300

// Onglet « Mes activités » : période, indicateurs et journal. Il n'est monté qu'à
// l'ouverture de l'onglet, donc rien n'est chargé tant qu'on ne le regarde pas.
export function ActivitiesPanel({ userId }: { userId: string }) {
  const [period, setPeriod] = useState<ActivityPeriod>("30d")
  const [type, setType] = useState<ActivityFilter>("all")
  const [searchInput, setSearchInput] = useState("")
  const search = useDebouncedValue(searchInput.trim(), SEARCH_DEBOUNCE_MS)

  return (
    <div className="flex flex-col gap-5">
      <RevealItem
        as="header"
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-lux-cream">
            Journal d&apos;activité
          </h2>
          <p className="text-sm text-lux-muted">
            Toutes vos actions sur le back-office, de la plus récente à la plus
            ancienne.
          </p>
        </div>
        <Select
          items={ACTIVITY_PERIOD_OPTIONS}
          value={period}
          onValueChange={(value) => value && setPeriod(value)}
        >
          <SelectTrigger
            aria-label="Période"
            className="h-9 w-full rounded-md border-lux-cream/12 bg-lux-surface-1 px-3 text-lux-cream sm:w-52 dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            alignItemWithTrigger={false}
            align="end"
            className="theme-lux ring-lux-cream/12"
          >
            {ACTIVITY_PERIOD_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </RevealItem>

      <RevealItem>
        <ActivityKpis userId={userId} period={period} />
      </RevealItem>

      <RevealItem>
        <ActivityFeed
          userId={userId}
          filters={{ type, search, period }}
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          onTypeChange={setType}
        />
      </RevealItem>
    </div>
  )
}
