"use client"

import { LandmarkIcon, PencilIcon, PhoneIcon, Trash2Icon } from "lucide-react"
import { motion, useIsPresent, useReducedMotion } from "motion/react"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EMPLOYEE } from "@/constants/employee"
import { NotFound } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useMediaQuery } from "@/hooks/use-media-query"
import { EASE_OUT } from "@/lib/animation"
import { toFullName } from "@/lib/full-name"

import { EMPLOYEE_PANEL_ID } from "../../hooks/use-employee-panel"
import type { EmployeeRowActions } from "../../hooks/use-employee-row-actions"
import { useFetchEmployee } from "../../hooks/use-fetch-employee"
import type { EmployeeAbilities } from "../../types/employee"
import { EmployeeDetailAccount } from "./employee-detail-account"
import {
  EmployeeDetailClose,
  EmployeeDetailHeader,
} from "./employee-detail-header"
import { DetailField, DetailSection } from "./employee-detail-section"

const PANEL_WIDTH = 360
const PANEL_GAP = 24
// Le seuil `sm` de Tailwind (40 rem) : en dessous, la vue mobile (le panneau au-dessus du tableau) ;
// à partir de là, le panneau est à droite du tableau.
const DESKTOP = "(min-width: 40rem)"
const DURATION = 0.35

const PANEL =
  "w-full overflow-hidden rounded-2xl border border-lux-gold/20 bg-lux-surface-1 text-lux-cream outline-none"

// Le panneau de détail d'un employé (maquette `RbeMX`, 360 px), à droite du tableau ; sous `sm`, il
// passe au-dessus. Il lit la fiche par `GET /api/v1/employee/[id]`, avec la ligne de la liste en
// attendant (`placeholder`). « Modifier la fiche » et « Supprimer l'employé » rouvrent les fenêtres de
// la page, selon les droits ; supprimer ferme le panneau. Échap et la croix le ferment. Pas de
// « Changer la photo » (la photo n'est pas encore envoyée par la page) ni de secteurs.
//
// Il entre et sort en changeant de largeur (de hauteur sous `sm`), avec un fondu : le tableau, qui
// prend la place restante, s'élargit et se rétrécit en même temps. À rendre sous `AnimatePresence`
// (la sortie). Le contenu garde la largeur du panneau pendant la transition : le texte ne se
// reflue pas, il est rogné par le conteneur. Sous « réduire les animations », la taille change d'un
// coup et seul le fondu reste. Une fois sorti, il garde la dernière fiche affichée et ne relit rien :
// une fiche qu'on vient de supprimer ne passerait pas en « introuvable » pendant qu'il se referme.
export function EmployeeDetailPanel({
  id,
  placeholder,
  abilities,
  actions,
  autoFocus,
  onClose,
}: {
  id: string
  placeholder?: Employee
  abilities: EmployeeAbilities
  actions: Pick<EmployeeRowActions, "edit" | "remove">
  // Ouvert par l'utilisateur : le panneau prend le focus (le navigateur le fait défiler en vue).
  autoFocus: boolean
  onClose: () => void
}) {
  const isPresent = useIsPresent()
  const { data, error, isError, refetch } = useFetchEmployee(
    id,
    placeholder,
    isPresent
  )
  // La dernière fiche affichée, pour la sortie (état ajusté pendant le rendu, comme le préconise
  // React : pas d'effet).
  const [lastShown, setLastShown] = useState<Employee>()
  if (data && data !== lastShown) setLastShown(data)
  const employee = data ?? (isPresent ? undefined : lastShown)

  const copy = useCopyToClipboard()
  const ref = useRef<HTMLElement>(null)
  const isDesktop = useMediaQuery(DESKTOP)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (autoFocus) ref.current?.focus()
  }, [id, autoFocus])

  const copyValue = (value: string, success: string) =>
    copy(value, { success, error: EMPLOYEE.error.copy })

  const hidden = isDesktop
    ? { width: 0, height: "auto", opacity: 0 }
    : { width: "100%", height: 0, opacity: 0 }
  const shown = isDesktop
    ? { width: PANEL_WIDTH + PANEL_GAP, height: "auto", opacity: 1 }
    : { width: "100%", height: "auto", opacity: 1 }

  return (
    <motion.div
      initial={hidden}
      animate={shown}
      exit={hidden}
      transition={{
        default: { duration: reduceMotion ? 0 : DURATION, ease: EASE_OUT },
        opacity: { duration: 0.25, ease: EASE_OUT },
      }}
      className="shrink-0 overflow-hidden max-sm:order-first sm:sticky sm:top-6"
    >
      <div className="pb-6 sm:w-[384px] sm:pb-0 sm:pl-6">
        <aside
          ref={ref}
          id={EMPLOYEE_PANEL_ID}
          tabIndex={-1}
          aria-label={
            employee
              ? `${EMPLOYEE.detail.panelLabel} ${toFullName(employee)}`
              : EMPLOYEE.detail.loading
          }
          aria-busy={!employee && !isError}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose()
          }}
          className={PANEL}
        >
          {employee ? (
            <>
              <EmployeeDetailHeader employee={employee} onClose={onClose} />
              <DetailSection title={EMPLOYEE.detail.contact}>
                <DetailField
                  icon={PhoneIcon}
                  label={EMPLOYEE.detail.phone}
                  value={employee.phone}
                  noValue={EMPLOYEE.noValue}
                  copyLabel={EMPLOYEE.detail.copyPhone}
                  onCopy={(value) =>
                    copyValue(value, EMPLOYEE.success.copyPhone)
                  }
                />
                <DetailField
                  icon={LandmarkIcon}
                  label={EMPLOYEE.detail.iban}
                  value={employee.iban}
                  noValue={EMPLOYEE.noValue}
                  mono
                  copyLabel={EMPLOYEE.detail.copyIban}
                  onCopy={(value) =>
                    copyValue(value, EMPLOYEE.success.copyIban)
                  }
                />
              </DetailSection>
              <EmployeeDetailAccount employee={employee} />
              {abilities.canUpdate || abilities.canDelete ? (
                <footer className="flex flex-col gap-2 px-[18px] pt-3 pb-4">
                  {abilities.canUpdate ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => actions.edit(employee)}
                      className="h-[38px] w-full gap-2 rounded-[9px] border-lux-gold/50 bg-transparent text-[12.5px] font-bold text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
                    >
                      <PencilIcon aria-hidden="true" className="size-3.5" />
                      {EMPLOYEE.detail.edit}
                    </Button>
                  ) : null}
                  {abilities.canDelete ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => actions.remove(employee, onClose)}
                      className="h-8 w-full gap-2 rounded-[9px] text-[12px] font-semibold text-lux-alert-soft/65 hover:bg-lux-alert/12 hover:text-lux-alert-soft"
                    >
                      <Trash2Icon aria-hidden="true" className="size-[13px]" />
                      {EMPLOYEE.detail.delete}
                    </Button>
                  ) : null}
                </footer>
              ) : null}
            </>
          ) : isError ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 px-6 py-12 text-center"
            >
              <p className="text-sm text-lux-text-soft">
                {error instanceof NotFound
                  ? EMPLOYEE.detail.notFound
                  : EMPLOYEE.detail.error}
              </p>
              {error instanceof NotFound ? null : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => refetch()}
                  className="h-9 rounded-md border-lux-gold/50 bg-transparent px-4 text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
                >
                  {EMPLOYEE.detail.retry}
                </Button>
              )}
              <EmployeeDetailClose onClose={onClose} />
            </div>
          ) : (
            <div className="flex flex-col gap-4 p-[18px]">
              <div className="flex justify-end">
                <EmployeeDetailClose onClose={onClose} />
              </div>
              <Skeleton className="h-6 w-2/3 bg-lux-cream/12" />
              <Skeleton className="h-10 w-full bg-lux-cream/8" />
              <Skeleton className="h-10 w-full bg-lux-cream/8" />
              <Skeleton className="h-9 w-full bg-lux-cream/8" />
            </div>
          )}
        </aside>
      </div>
    </motion.div>
  )
}
