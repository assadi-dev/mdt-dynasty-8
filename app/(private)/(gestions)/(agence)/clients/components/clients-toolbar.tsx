"use client"

import { PlusIcon, SearchIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CLIENT } from "@/constants/client"
import { CLIENT_GENDERS } from "@/features/clients/dto/schema"

import type { ClientFilters } from "../hooks/use-clients-list"
import {
  ALL,
  GENDER_FILTER_OPTIONS,
  STATUS_FILTER_OPTIONS,
  toResultsLabel,
} from "../services/clients.utils"

const SELECT_TRIGGER =
  "h-9 w-full rounded-md border-lux-cream/12 bg-lux-surface-1 px-3 text-lux-cream sm:w-44 dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3"

const isGender = (value: string): value is (typeof CLIENT_GENDERS)[number] =>
  CLIENT_GENDERS.some((gender) => gender === value)

const toStatus = (isDead: boolean | null) =>
  isDead === null ? ALL : isDead ? "dead" : "alive"

// Recherche, filtres et bouton d'ajout. Le seul bouton or plein de la page est « Ajouter un
// client ». `total` est le nombre de clients qui correspondent aux filtres (pas seulement la
// page affichée) ; absent tant que la liste charge.
export function ClientsToolbar({
  filters,
  onFiltersChange,
  onReset,
  hasFilters,
  total,
  canCreate,
  onCreate,
}: {
  filters: ClientFilters
  onFiltersChange: (patch: Partial<ClientFilters>) => void
  onReset: () => void
  hasFilters: boolean
  total: number | null
  canCreate: boolean
  onCreate: () => void
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative sm:w-64">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-lux-text-dim"
          />
          <Input
            type="search"
            aria-label={CLIENT.filter.searchLabel}
            placeholder={CLIENT.filter.search}
            value={filters.search}
            onChange={(event) =>
              onFiltersChange({ search: event.target.value })
            }
            className="h-9 rounded-md border-lux-cream/12 bg-lux-surface-1 pl-9 text-lux-cream placeholder:text-lux-text-dim focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus focus-visible:ring-0 dark:bg-lux-surface-1"
          />
        </div>

        <Select
          items={GENDER_FILTER_OPTIONS}
          value={filters.gender ?? ALL}
          onValueChange={(value) =>
            onFiltersChange({
              gender: value && isGender(value) ? value : null,
            })
          }
        >
          <SelectTrigger
            aria-label={CLIENT.filter.gender}
            className={SELECT_TRIGGER}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            alignItemWithTrigger={false}
            className="theme-lux ring-lux-cream/12"
          >
            {GENDER_FILTER_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={STATUS_FILTER_OPTIONS}
          value={toStatus(filters.isDead)}
          onValueChange={(value) =>
            onFiltersChange({
              isDead:
                value === "dead" ? true : value === "alive" ? false : null,
            })
          }
        >
          <SelectTrigger
            aria-label={CLIENT.filter.status}
            className={SELECT_TRIGGER}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            alignItemWithTrigger={false}
            className="theme-lux ring-lux-cream/12"
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters ? (
          <Button
            type="button"
            variant="ghost"
            onClick={onReset}
            className="h-9 rounded-md px-3 text-lux-muted hover:bg-lux-cream/8 hover:text-lux-cream dark:hover:bg-lux-cream/8"
          >
            <XIcon />
            {CLIENT.filter.reset}
          </Button>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-4 lg:justify-end">
        {total === null ? null : (
          <p
            aria-live="polite"
            className="rounded-full border border-lux-cream/12 bg-lux-surface-1 px-3 py-1 text-sm text-lux-muted tabular-nums"
          >
            {toResultsLabel(total)}
          </p>
        )}
        {canCreate ? (
          <Button
            type="button"
            onClick={onCreate}
            className="h-9 rounded-md px-4 font-semibold"
          >
            <PlusIcon />
            {CLIENT.button.create}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
