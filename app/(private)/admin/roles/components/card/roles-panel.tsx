"use client"

import { InfoIcon, PlusIcon } from "lucide-react"

import { ListError } from "@/components/shared/ListStates/list-states"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ROLE } from "@/constants/role"
import type { RoleListItem } from "@/features/roles/dto/schema"

import { RoleCard } from "./role-card"

const SKELETONS = 5

// Le panneau de gauche (maquette `tKGJU`) : les rôles classés par rang, « Créer un rôle » et le rappel
// des règles de gestion. Squelettes au premier chargement, « Réessayer » si la liste échoue.
export function RolesPanel({
  roles,
  isPending,
  isError,
  onRetry,
  selectedId,
  onSelect,
  canCreate,
  onCreate,
}: {
  roles: RoleListItem[] | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  selectedId: string | undefined
  onSelect: (id: string) => void
  canCreate: boolean
  onCreate: () => void
}) {
  return (
    <aside
      aria-label={ROLE.panel.list}
      className="flex flex-col gap-4 rounded-2xl border border-lux-cream/12 bg-lux-surface-1 p-4"
    >
      <header className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-lux-cream">
            {ROLE.panel.title}
          </h2>
          {roles ? (
            <span className="rounded-full bg-lux-cream/8 px-2 py-0.5 text-xs text-lux-muted">
              {roles.length}{" "}
              {roles.length > 1 ? ROLE.panel.countMany : ROLE.panel.countOne}
            </span>
          ) : null}
        </div>
        <p className="text-xs text-lux-text-dim">{ROLE.panel.subtitle}</p>
      </header>

      {isError ? (
        <ListError onRetry={onRetry} />
      ) : (
        <ul className="flex flex-col gap-2">
          {isPending
            ? Array.from({ length: SKELETONS }, (_, index) => (
                <li key={index}>
                  <Skeleton className="h-14 w-full rounded-xl" />
                </li>
              ))
            : roles?.map((role) => (
                <RoleCard
                  key={role.id}
                  role={role}
                  selected={role.id === selectedId}
                  onSelect={onSelect}
                />
              ))}
        </ul>
      )}

      {canCreate ? (
        <Button
          type="button"
          variant="outline"
          onClick={onCreate}
          className="h-10 gap-2 rounded-xl border-dashed border-lux-gold/50 bg-transparent text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
        >
          <PlusIcon aria-hidden="true" className="size-4" />
          {ROLE.button.create}
        </Button>
      ) : null}

      <div className="flex items-start gap-2.5 rounded-xl border border-lux-cream/12 bg-lux-ink p-3">
        <InfoIcon
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-lux-gold"
        />
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-lux-cream">
            {ROLE.panel.rulesTitle}
          </p>
          <p className="text-xs text-lux-text-dim">{ROLE.panel.rules}</p>
        </div>
      </div>
    </aside>
  )
}
