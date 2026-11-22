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
      // Sur tablette et desktop, il prend la hauteur qui reste dans l'éditeur et sa liste défile sous
      // son en-tête (cf. `RoleEditor`).
      className="@container flex flex-col gap-3 rounded-xl border border-foreground/12 bg-background p-4 fit-screen:min-h-0 fit-screen:flex-1"
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          {ROLE.editor.summaryTitle}
        </h3>
        <p className="text-xs text-meta">
          {countActions(permissions)} / {TOTAL_PERMISSIONS} {ROLE.action.many} ·{" "}
          {pages.granted} / {pages.total} {ROLE.editor.pageMany}
        </p>
      </header>

      <div className="flex flex-col fit-screen:-mr-2 fit-screen:min-h-0 fit-screen:overflow-y-auto fit-screen:pr-2">
        {sections.map((section) => (
          <div key={section.label} className="flex flex-col">
            <p className="pt-3 pb-1 text-[11px] font-semibold tracking-wide text-meta uppercase">
              {section.label}
            </p>
            {section.rows.map(({ page, granted, total, fullControl }) => (
              <div
                key={page.resource}
                // Récapitulatif étroit (colonne de tablette, smartphone) : le nom de la page passe sur sa
                // propre ligne, au-dessus des pastilles, plutôt que de les écraser.
                className="flex flex-wrap items-start gap-x-3 gap-y-1.5 border-t border-foreground/8 py-2"
              >
                <p className="shrink-0 basis-full text-sm text-fg-2 @md:w-40 @md:basis-auto">
                  {page.label}
                </p>
                <ul className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                  {fullControl ? (
                    <li className="rounded-xs bg-primary/16 px-1.5 py-0.5 text-[11px] font-medium text-gold-soft">
                      {actionLabel(wildcardOf(page.resource))}
                    </li>
                  ) : granted.length === 0 ? (
                    <li className="text-xs text-meta">
                      {ROLE.editor.noAccess}
                    </li>
                  ) : (
                    granted.map((permission) => (
                      <li
                        key={permission}
                        className="rounded-xs bg-primary/16 px-1.5 py-0.5 text-[11px] font-medium text-gold-soft"
                      >
                        {actionLabel(permission)}
                      </li>
                    ))
                  )}
                </ul>
                <span className="w-9 shrink-0 text-right text-xs text-meta tabular-nums">
                  {granted.length} / {total}
                </span>
                {onEditPage ? (
                  <button
                    type="button"
                    onClick={() => onEditPage(page.resource)}
                    aria-label={`${ROLE.editor.editPage} ${page.label}`}
                    className="grid size-6 shrink-0 place-items-center rounded-md text-meta outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:shadow-lux-focus"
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
