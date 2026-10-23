"use client"

import { PencilIcon } from "lucide-react"

import { actionLabel, wildcardOf } from "@/constants/permissions"
import { ROLE } from "@/constants/role"
import type {
  Permission,
  Resource,
} from "@/features/roles/entities/permissions"

import {
  countActions,
  countPages,
  toSummary,
  TOTAL_PERMISSIONS,
} from "../../services/roles.utils"

// Le récapitulatif du rôle : par section du menu, par page, les actions accordées en pastilles et
// « 3 / 4 ». C'est la vue d'ensemble que la liste en cascade cache : elle reste toujours affichée.
// `onEditPage` (absent en lecture seule) ouvre la liste directement sur la page de la ligne.
export function PermissionSummary({
  permissions,
  onEditPage,
}: {
  permissions: Permission[]
  onEditPage?: (resource: Resource) => void
}) {
  const sections = toSummary(permissions)
  const pages = countPages(permissions)

  return (
    <section
      aria-label={ROLE.editor.summaryTitle}
      className="flex flex-col gap-3 rounded-xl border border-lux-cream/12 bg-lux-ink p-4"
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-lux-cream">
          {ROLE.editor.summaryTitle}
        </h3>
        <p className="text-xs text-lux-text-dim">
          {countActions(permissions)} / {TOTAL_PERMISSIONS} {ROLE.action.many} ·{" "}
          {pages.granted} / {pages.total} {ROLE.editor.pageMany}
        </p>
      </header>

      <div className="flex flex-col">
        {sections.map((section) => (
          <div key={section.label} className="flex flex-col">
            <p className="pt-3 pb-1 text-[11px] font-semibold tracking-wide text-lux-text-dim uppercase">
              {section.label}
            </p>
            {section.rows.map(({ page, granted, total, fullControl }) => (
              <div
                key={page.resource}
                className="flex items-start gap-3 border-t border-lux-cream/8 py-2"
              >
                <p className="w-40 shrink-0 text-sm text-lux-text-soft max-sm:w-28">
                  {page.label}
                </p>
                <ul className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                  {fullControl ? (
                    <li className="rounded-xs bg-lux-gold/16 px-1.5 py-0.5 text-[11px] font-medium text-lux-gold-soft">
                      {actionLabel(wildcardOf(page.resource))}
                    </li>
                  ) : granted.length === 0 ? (
                    <li className="text-xs text-lux-text-dim">
                      {ROLE.editor.noAccess}
                    </li>
                  ) : (
                    granted.map((permission) => (
                      <li
                        key={permission}
                        className="rounded-xs bg-lux-gold/16 px-1.5 py-0.5 text-[11px] font-medium text-lux-gold-soft"
                      >
                        {actionLabel(permission)}
                      </li>
                    ))
                  )}
                </ul>
                <span className="w-9 shrink-0 text-right text-xs text-lux-text-dim tabular-nums">
                  {granted.length} / {total}
                </span>
                {onEditPage ? (
                  <button
                    type="button"
                    onClick={() => onEditPage(page.resource)}
                    aria-label={`${ROLE.editor.editPage} ${page.label}`}
                    className="grid size-6 shrink-0 place-items-center rounded-md text-lux-text-dim outline-none hover:bg-lux-cream/8 hover:text-lux-cream focus-visible:shadow-lux-focus"
                  >
                    <PencilIcon aria-hidden="true" className="size-3.5" />
                  </button>
                ) : (
                  <span aria-hidden="true" className="size-6 shrink-0" />
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
