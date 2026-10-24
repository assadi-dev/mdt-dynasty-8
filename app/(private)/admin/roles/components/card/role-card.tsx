"use client"

import { ChevronRightIcon, LockIcon } from "lucide-react"

import { ROLE } from "@/constants/role"
import type { RoleListItem } from "@/features/roles/dto/schema"
import { cn } from "@/lib/utils"

import { toRankNumber, toRoleMeta } from "../../services/roles.utils"

const BADGE: Record<"system" | "default", string> = {
  system: ROLE.badge.system,
  default: ROLE.badge.default,
}

// Un rôle du panneau de gauche : son rang, son nom (avec SYSTÈME ou PAR DÉFAUT), combien de membres et
// d'actions. Le cadenas dit que l'utilisateur ne peut pas le modifier. Un bouton : il ouvre le rôle dans
// l'éditeur (`aria-current` pour celui qui l'est déjà).
export function RoleCard({
  role,
  selected,
  onSelect,
}: {
  role: RoleListItem
  selected: boolean
  onSelect: (id: string) => void
}) {
  return (
    <li>
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        onClick={() => onSelect(role.id)}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors outline-none focus-visible:shadow-lux-focus",
          selected
            ? "border-lux-gold/50 bg-lux-gold/12"
            : "border-lux-cream/12 bg-lux-ink hover:bg-lux-surface-3"
        )}
      >
        <span
          aria-hidden="true"
          className="w-5 shrink-0 text-xs text-lux-text-dim tabular-nums"
        >
          {toRankNumber(role.level)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-lux-cream">
              {role.name}
            </span>
            {role.kind !== "custom" ? (
              <span className="shrink-0 rounded-xs bg-lux-gold/16 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-lux-gold">
                {BADGE[role.kind]}
              </span>
            ) : null}
          </span>
          <span className="truncate text-xs text-lux-muted">
            {toRoleMeta(role)}
          </span>
        </span>
        {!role.editable ? (
          <>
            <LockIcon
              aria-hidden="true"
              className="size-3.5 shrink-0 text-lux-text-dim"
            />
            <span className="sr-only">{ROLE.panel.locked}</span>
          </>
        ) : null}
        <ChevronRightIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-lux-text-dim"
        />
      </button>
    </li>
  )
}
