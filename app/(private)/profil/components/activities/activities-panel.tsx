"use client"

import { useState } from "react"

import { RevealItem } from "@/components/shared/Motion/reveal"
import { PeriodPicker } from "@/components/shared/PeriodPicker/period-picker"
import { ACTIVITY } from "@/constants/activity"
import type { ActivityType } from "@/features/audit/dto/schema"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { DEFAULT_PRESET, presetPeriod, type Period } from "@/lib/period"

import { ActivityFeed } from "./activity-feed"
import { ActivityKpis } from "./activity-kpis"

const SEARCH_DEBOUNCE_MS = 300

// Onglet « Mes activités » : période, indicateurs et journal. Il n'est monté qu'à
// l'ouverture de l'onglet, donc rien n'est chargé tant qu'on ne le regarde pas.
// La période est celle du tableau de bord : le même sélecteur de plage de jours (calendrier et périodes prédéfinies), la semaine en
// cours par défaut ; « Toute la période » ne borne rien.
export function ActivitiesPanel({ userId }: { userId: string }) {
  // « Aujourd'hui » à l'ouverture de l'onglet : il date la période par défaut (le lundi à aujourd'hui).
  const [today] = useState(() => new Date())
  const [selection, setSelection] = useState<{
    period: Period
    // La période prédéfinie que l'on connaît déjà (la valeur par défaut) : le bouton la nomme dès le rendu serveur.
    preset: typeof DEFAULT_PRESET | null
  }>(() => ({
    period: presetPeriod(DEFAULT_PRESET, today),
    preset: DEFAULT_PRESET,
  }))
  const [types, setTypes] = useState<ActivityType[]>([])
  const [searchInput, setSearchInput] = useState("")
  const search = useDebouncedValue(searchInput.trim(), SEARCH_DEBOUNCE_MS)
  const { period, preset } = selection

  return (
    <div className="flex flex-col gap-5">
      <RevealItem
        as="header"
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-foreground">
            Journal d&apos;activité
          </h2>
          <p className="text-sm text-muted-foreground">
            Toutes vos actions sur le back-office, de la plus récente à la plus
            ancienne.
          </p>
        </div>
        <PeriodPicker
          texts={ACTIVITY.period}
          period={period}
          preset={preset}
          onChange={(next) => setSelection({ period: next, preset: null })}
        />
      </RevealItem>

      <RevealItem>
        <ActivityKpis userId={userId} period={period} />
      </RevealItem>

      <RevealItem>
        <ActivityFeed
          userId={userId}
          filters={{ types, search, period }}
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          onTypesChange={setTypes}
        />
      </RevealItem>
    </div>
  )
}
