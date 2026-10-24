"use client"

import { CopyIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ROLE } from "@/constants/role"
import {
  ROLE_NAME_MAX_LENGTH,
  type RoleListItem,
} from "@/features/roles/dto/schema"
import { cn } from "@/lib/utils"

import { toRankLabel } from "../../services/roles.utils"

// L'en-tête de l'éditeur : le rang et le type du rôle, son nom (renommable pour un rôle
// personnalisé : le nouveau nom rejoint les modifications à enregistrer), « Dupliquer » et
// « Supprimer ». Chaque action n'apparaît que si elle est permise.
export function RoleEditorHeader({
  role,
  name,
  canRename,
  onRename,
  onDuplicate,
  onDelete,
}: {
  role: RoleListItem
  // Le nom affiché : celui du brouillon, sinon l'enregistré.
  name: string
  canRename: boolean
  onRename: (name: string) => void
  onDuplicate?: () => void
  onDelete?: () => void
}) {
  const [editing, setEditing] = useState(false)

  function commit(value: string) {
    setEditing(false)
    if (value.trim() !== "") onRename(value)
  }

  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1.5">
        <p className="flex items-center gap-2">
          <span className="rounded-xs bg-lux-gold/16 px-1.5 py-0.5 text-[11px] font-semibold text-lux-gold">
            {toRankLabel(role.level)}
          </span>
          <span className="text-xs text-lux-text-dim">
            {ROLE.kind[role.kind]}
          </span>
        </p>

        {editing ? (
          <Input
            autoFocus
            defaultValue={name}
            maxLength={ROLE_NAME_MAX_LENGTH}
            aria-label={ROLE.editor.renameLabel}
            onBlur={(event) => commit(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") commit(event.currentTarget.value)
              if (event.key === "Escape") setEditing(false)
            }}
            className="h-10 w-72 max-w-full rounded-md border-lux-gold/50 bg-lux-ink px-3 text-xl font-semibold text-lux-cream shadow-lux-focus focus-visible:ring-0 md:text-xl dark:bg-lux-ink"
          />
        ) : (
          <div className="flex min-w-0 items-center gap-2">
            <h2
              className={cn(
                "truncate text-xl font-semibold text-lux-cream",
                name !== role.name && "text-lux-gold-soft"
              )}
            >
              {name}
            </h2>
            {canRename ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                aria-label={ROLE.button.rename}
                className="grid size-7 shrink-0 place-items-center rounded-md text-lux-text-dim outline-none hover:bg-lux-cream/8 hover:text-lux-cream focus-visible:shadow-lux-focus"
              >
                <PencilIcon aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {onDuplicate ? (
          <Button
            type="button"
            variant="outline"
            onClick={onDuplicate}
            className="h-9 gap-2 rounded-md px-3"
          >
            <CopyIcon aria-hidden="true" className="size-4" />
            {ROLE.button.duplicate}
          </Button>
        ) : null}
        {onDelete ? (
          <Button
            type="button"
            variant="outline"
            onClick={onDelete}
            className="h-9 gap-2 rounded-md border-lux-alert/40 px-3 text-lux-alert-soft hover:bg-lux-alert-strong/16 hover:text-lux-alert-soft dark:border-lux-alert/40"
          >
            <Trash2Icon aria-hidden="true" className="size-4" />
            {ROLE.button.delete}
          </Button>
        ) : null}
      </div>
    </header>
  )
}
