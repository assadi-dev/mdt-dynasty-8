"use client"

import {
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ListChecksIcon,
  SearchIcon,
} from "lucide-react"
import { useState } from "react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  actionLabel,
  pageLabel,
  PERMISSION_SECTIONS,
  permissionsOf,
  wildcardOf,
} from "@/constants/permissions"
import { ROLE } from "@/constants/role"
import {
  isWildcard,
  type Permission,
  type Resource,
} from "@/features/roles/entities/permissions"
import { cn } from "@/lib/utils"

import {
  countActions,
  countPages,
  countResource,
  isImpliedByWildcard,
  isRequiredRead,
  isSystemOnly,
  permissionState,
  searchEntries,
  type PickerEntry,
} from "../../services/roles.utils"

const FOOTER_BUTTON =
  "rounded-md px-2 py-1 text-xs font-medium text-lux-muted transition-colors hover:bg-lux-cream/8 hover:text-lux-cream focus-visible:shadow-lux-focus focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40"

// La liste en cascade des actions d'un rôle (maquettes `HJ6gZ`, `tKGJU` et `W77BxV`) : un bouton
// ouvre une liste de pages (niveau 1) ; une page ouvre ses actions (niveau 2) ; une saisie cherche
// d'une page à l'autre (« supprimer » donne tous les `*:delete`). Cocher une action coche « Voir ».
// `saved` sert à marquer ce qui change par rapport à l'enregistré ; `grantable` à désactiver ce
// qu'on n'a pas le droit de changer. `page` et `open` sont à l'appelant : le récapitulatif ouvre la
// liste directement sur une page.
export function PermissionPicker({
  permissions,
  saved,
  grantable,
  page,
  onPageChange,
  open,
  onOpenChange,
  onToggle,
  onSetMany,
  onSetAll,
}: {
  permissions: Permission[]
  saved: Permission[]
  grantable: Permission[]
  page: Resource | null
  onPageChange: (page: Resource | null) => void
  open: boolean
  onOpenChange: (open: boolean) => void
  onToggle: (permission: Permission) => void
  onSetMany: (targets: readonly Permission[], checked: boolean) => void
  onSetAll: (checked: boolean) => void
}) {
  const [query, setQuery] = useState("")
  const searching = query.trim() !== ""
  const pages = countPages(permissions)

  function handleOpenChange(next: boolean) {
    onOpenChange(next)
    if (!next) {
      setQuery("")
      onPageChange(null)
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        className="flex h-11 w-full items-center gap-3 rounded-md border border-lux-cream/12 bg-lux-ink px-3.5 text-left text-sm text-lux-cream transition-colors outline-none hover:bg-lux-surface-3 focus-visible:border-lux-gold/50 focus-visible:shadow-lux-focus data-popup-open:border-lux-gold/50"
        aria-label={ROLE.editor.actionsLabel}
      >
        <ListChecksIcon aria-hidden="true" className="size-4 text-lux-gold" />
        <span className="flex-1 font-medium">
          {countActions(permissions)}{" "}
          {countActions(permissions) > 1
            ? ROLE.editor.selectedMany
            : ROLE.editor.selectedOne}
        </span>
        <span className="rounded-full bg-lux-gold/16 px-2 py-0.5 text-xs font-medium text-lux-gold">
          {pages.granted}{" "}
          {pages.granted > 1 ? ROLE.editor.pageMany : ROLE.editor.pageOne}
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          className="size-4 text-lux-text-dim"
        />
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-(--anchor-width) min-w-[min(22rem,calc(100vw-2rem))] gap-0 overflow-hidden rounded-xl bg-lux-surface-1 p-0 text-lux-cream ring-lux-cream/12"
      >
        <div className="flex items-center gap-2 border-b border-lux-cream/12 px-3 py-2.5">
          {page && !searching ? (
            <button
              type="button"
              onClick={() => onPageChange(null)}
              aria-label={ROLE.picker.back}
              className="grid size-7 shrink-0 place-items-center rounded-md text-lux-muted outline-none hover:bg-lux-cream/8 hover:text-lux-cream focus-visible:shadow-lux-focus"
            >
              <ChevronLeftIcon aria-hidden="true" className="size-4" />
            </button>
          ) : (
            <SearchIcon
              aria-hidden="true"
              className="ml-1 size-4 shrink-0 text-lux-text-dim"
            />
          )}
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={
              page
                ? `${ROLE.picker.searchActions} ${pageLabel(page)}…`
                : ROLE.picker.searchPages
            }
            aria-label={ROLE.picker.searchPages}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-sm text-lux-cream outline-none placeholder:text-lux-text-dim"
          />
        </div>

        <div className="max-h-[22rem] overflow-y-auto p-1.5">
          {searching ? (
            <SearchResults
              entries={searchEntries(query)}
              permissions={permissions}
              saved={saved}
              grantable={grantable}
              onToggle={onToggle}
              onSetMany={onSetMany}
            />
          ) : page ? (
            <PageActions
              resource={page}
              permissions={permissions}
              saved={saved}
              grantable={grantable}
              onToggle={onToggle}
            />
          ) : (
            <PageList permissions={permissions} onOpenPage={onPageChange} />
          )}
        </div>

        <PickerFooter
          searching={searching}
          page={page}
          permissions={permissions}
          grantable={grantable}
          onSetMany={onSetMany}
          onSetAll={onSetAll}
        />
      </PopoverContent>
    </Popover>
  )
}

// Niveau 1 : les pages, par section du menu, avec « 3 / 4 » ou « Aucune ».
function PageList({
  permissions,
  onOpenPage,
}: {
  permissions: Permission[]
  onOpenPage: (page: Resource) => void
}) {
  return (
    <>
      {PERMISSION_SECTIONS.map((section) => (
        <div key={section.label} className="flex flex-col">
          <p className="px-2.5 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-lux-text-dim uppercase">
            {section.label}
          </p>
          {section.pages.map((entry) => {
            const { granted, total } = countResource(
              permissions,
              entry.resource
            )
            const fullControl = permissions.includes(wildcardOf(entry.resource))
            return (
              <button
                key={entry.resource}
                type="button"
                onClick={() => onOpenPage(entry.resource)}
                className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-left outline-none hover:bg-lux-cream/8 focus-visible:shadow-lux-focus"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium text-lux-cream">
                    {entry.label}
                  </span>
                  <span className="text-[11px] text-lux-text-dim">
                    {entry.resource}:*
                  </span>
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs tabular-nums",
                    granted > 0
                      ? "bg-lux-gold/16 text-lux-gold"
                      : "text-lux-text-dim"
                  )}
                >
                  {fullControl
                    ? actionLabel(wildcardOf(entry.resource))
                    : granted > 0
                      ? `${granted} / ${total}`
                      : ROLE.picker.none}
                </span>
                <ChevronRightIcon
                  aria-hidden="true"
                  className="size-4 text-lux-text-dim"
                />
              </button>
            )
          })}
        </div>
      ))}
    </>
  )
}

// Niveau 2 : la page, son « Contrôle total » (`link:*`, qui prend la place de « Tout cocher »), puis
// ses actions avec leur clé.
function PageActions({
  resource,
  permissions,
  saved,
  grantable,
  onToggle,
}: {
  resource: Resource
  permissions: Permission[]
  saved: Permission[]
  grantable: Permission[]
  onToggle: (permission: Permission) => void
}) {
  return (
    <div className="flex flex-col">
      <p className="truncate px-2.5 py-1.5 text-sm font-semibold text-lux-cream">
        {pageLabel(resource)}
      </p>
      {[wildcardOf(resource), ...permissionsOf(resource)].map((permission) => (
        <ActionRow
          key={permission}
          permission={permission}
          permissions={permissions}
          saved={saved}
          grantable={grantable}
          onToggle={onToggle}
        />
      ))}
    </div>
  )
}

// Une case à cocher : l'action, sa clé, et ce qui l'empêche de changer (« Requis », « Inclus » par le
// contrôle total de la page, « Admin », une action qu'on ne possède pas).
function ActionRow({
  permission,
  permissions,
  saved,
  grantable,
  onToggle,
  context,
}: {
  permission: Permission
  permissions: Permission[]
  saved: Permission[]
  grantable: Permission[]
  onToggle: (permission: Permission) => void
  // La page de l'action, quand la liste mêle plusieurs pages (résultats d'une recherche).
  context?: string
}) {
  const checked = permissions.includes(permission)
  const implied = isImpliedByWildcard(permissions, permission)
  const required = !implied && isRequiredRead(permissions, permission)
  const reserved = isSystemOnly(permission)
  const locked = !grantable.includes(permission)
  const disabled = locked || required || implied
  const state = permissionState(saved, permissions, permission)

  const hint = reserved
    ? ROLE.picker.systemOnlyHint
    : locked
      ? ROLE.picker.notGrantable
      : undefined

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      title={hint}
      onClick={() => {
        if (!disabled) onToggle(permission)
      }}
      className={cn(
        "flex items-center gap-3 rounded-lg px-2.5 py-2 text-left outline-none focus-visible:shadow-lux-focus",
        disabled ? "cursor-not-allowed" : "hover:bg-lux-cream/8"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-colors",
          checked
            ? "border-lux-gold bg-lux-gold text-lux-ink"
            : "border-lux-cream/30",
          disabled && "opacity-50"
        )}
      >
        {checked ? <CheckIcon className="size-3" strokeWidth={3} /> : null}
      </span>
      <span
        className={cn("flex min-w-0 flex-1 flex-col", disabled && "opacity-70")}
      >
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span
            className={cn(
              "text-sm text-lux-cream",
              isWildcard(permission) ? "font-semibold" : "font-medium"
            )}
          >
            {actionLabel(permission)}
            {context ? (
              <span className="font-normal text-lux-muted"> · {context}</span>
            ) : null}
          </span>
          {required || implied ? (
            <span className="rounded-xs bg-lux-cream/8 px-1.5 py-0.5 text-[10px] font-semibold text-lux-muted">
              {implied ? ROLE.picker.included : ROLE.picker.required}
            </span>
          ) : null}
          {reserved ? (
            <span className="rounded-xs bg-lux-gold/16 px-1.5 py-0.5 text-[10px] font-semibold text-lux-gold">
              {ROLE.picker.systemOnly}
            </span>
          ) : null}
          {state ? (
            <span className="rounded-xs bg-lux-gold/16 px-1.5 py-0.5 text-[10px] font-semibold text-lux-gold">
              {state === "added" ? ROLE.picker.added : ROLE.picker.removed}
            </span>
          ) : null}
        </span>
        <span className="text-[11px] text-lux-text-dim">{permission}</span>
      </span>
    </button>
  )
}

// Résultats d'une recherche, toutes pages confondues, avec « Tout cocher (n) ».
function SearchResults({
  entries,
  permissions,
  saved,
  grantable,
  onToggle,
  onSetMany,
}: {
  entries: PickerEntry[]
  permissions: Permission[]
  saved: Permission[]
  grantable: Permission[]
  onToggle: (permission: Permission) => void
  onSetMany: (targets: readonly Permission[], checked: boolean) => void
}) {
  if (entries.length === 0) {
    return (
      <p className="px-3 py-6 text-center text-sm text-lux-text-dim">
        {ROLE.picker.noResult}
      </p>
    )
  }
  const changeable = entries
    .map((entry) => entry.permission)
    .filter((permission) => grantable.includes(permission))
  const allChecked =
    changeable.length > 0 &&
    changeable.every((permission) => permissions.includes(permission))
  const pageCount = new Set(entries.map((entry) => entry.page.resource)).size

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
        <p className="text-[11px] text-lux-text-dim">
          {entries.length}{" "}
          {entries.length > 1 ? ROLE.picker.resultsMany : ROLE.picker.results} ·{" "}
          {pageCount}{" "}
          {pageCount > 1 ? ROLE.editor.pageMany : ROLE.editor.pageOne}
        </p>
        <button
          type="button"
          disabled={changeable.length === 0}
          onClick={() => onSetMany(changeable, !allChecked)}
          className={FOOTER_BUTTON}
        >
          {allChecked
            ? ROLE.picker.clearPage
            : `${ROLE.picker.selectAll} (${changeable.length})`}
        </button>
      </div>
      {entries.map((entry) => (
        <ActionRow
          key={entry.permission}
          permission={entry.permission}
          permissions={permissions}
          saved={saved}
          grantable={grantable}
          onToggle={onToggle}
          context={entry.page.label}
        />
      ))}
    </div>
  )
}

function PickerFooter({
  searching,
  page,
  permissions,
  grantable,
  onSetMany,
  onSetAll,
}: {
  searching: boolean
  page: Resource | null
  permissions: Permission[]
  grantable: Permission[]
  onSetMany: (targets: readonly Permission[], checked: boolean) => void
  onSetAll: (checked: boolean) => void
}) {
  if (searching) {
    return (
      <p className="border-t border-lux-cream/12 px-3 py-2 text-[11px] text-lux-text-dim">
        {ROLE.picker.impliedHint}
      </p>
    )
  }

  if (page) {
    const { granted, total } = countResource(permissions, page)
    return (
      <div className="flex items-center justify-between gap-2 border-t border-lux-cream/12 px-3 py-2">
        <button
          type="button"
          onClick={() => onSetMany(permissionsOf(page), false)}
          className={FOOTER_BUTTON}
        >
          {ROLE.picker.clearPage}
        </button>
        <span className="text-xs text-lux-text-dim tabular-nums">
          {granted} / {total}
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between gap-2 border-t border-lux-cream/12 px-3 py-2">
      <button
        type="button"
        onClick={() => onSetAll(false)}
        className={FOOTER_BUTTON}
      >
        {ROLE.picker.clearAll}
      </button>
      <button
        type="button"
        disabled={grantable.length === 0}
        onClick={() => onSetAll(true)}
        className={cn(FOOTER_BUTTON, "text-lux-gold hover:text-lux-gold-soft")}
      >
        {ROLE.picker.grantAll}
      </button>
    </div>
  )
}
