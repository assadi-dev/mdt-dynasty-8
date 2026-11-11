"use client"

import { LandmarkIcon, MapPinIcon, PhoneIcon } from "lucide-react"
import { motion, useIsPresent, useReducedMotion } from "motion/react"
import { useEffect, useRef, useState } from "react"

import {
  DetailField,
  DetailSection,
} from "@/components/shared/DetailPanel/detail-section"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { EMPLOYEE } from "@/constants/employee"
import { NotFound } from "@/core/http/http-errors"
import type { Employee } from "@/features/employees/dto/schema"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { EASE_OUT } from "@/lib/animation"
import { toFullName } from "@/lib/full-name"

import { EMPLOYEE_PANEL_ID } from "../../hooks/use-employee-panel"
import type { EmployeeRowActions } from "../../hooks/use-employee-row-actions"
import { useFetchEmployee } from "../../hooks/use-fetch-employee"
import { formatEmployeeZones } from "../../services/employees.utils"
import type { EmployeeAbilities } from "../../types/employee"
import { EmployeeDetailAccount } from "./employee-detail-account"
import {
  EmployeeDetailClose,
  EmployeeDetailHeader,
} from "./employee-detail-header"

const PANEL_WIDTH = 360
const PANEL_GAP = 24
const DURATION = 0.35

const PANEL =
  "w-full overflow-hidden rounded-2xl border border-lux-gold/20 bg-lux-surface-1 text-lux-cream outline-none"

// Le panneau de détail d'un employé (maquette `RbeMX`, 360 px), à droite du tableau. Il n'existe qu'à
// partir de `sm` : en vue mobile la page ne le rend pas (`useEmployeePanel`). Il lit la fiche par `GET /api/v1/employee/[id]`, avec la ligne de la liste en
// attendant (`placeholder`). **Pas de pied d'actions** (« Modifier la fiche » et « Supprimer l'employé » ont été retirés le
// 11/11/2026) : modifier et supprimer se font par le menu « ⋮ » de la ligne. Seule la pastille « Changer la photo » du
// portrait (`employee:update-photo`) rouvre une fenêtre de la page. Échap et la croix le ferment. Pas de secteurs. Sa
// section « Affectation » donne les zones de l'employé, ou « Non affecté ».
//
// Il entre et sort en changeant de largeur, avec un fondu : le tableau, qui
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
  actions: Pick<EmployeeRowActions, "changePhoto">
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
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (autoFocus) ref.current?.focus()
  }, [id, autoFocus])

  const copyValue = (value: string, success: string) =>
    copy(value, { success, error: EMPLOYEE.error.copy })

  const hidden = { width: 0, opacity: 0 }
  const shown = { width: PANEL_WIDTH + PANEL_GAP, opacity: 1 }

  return (
    <motion.div
      initial={hidden}
      animate={shown}
      exit={hidden}
      transition={{
        default: { duration: reduceMotion ? 0 : DURATION, ease: EASE_OUT },
        opacity: { duration: 0.25, ease: EASE_OUT },
      }}
      className="sticky top-6 shrink-0 overflow-hidden"
    >
      <div className="w-[384px] pl-6">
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
              <EmployeeDetailHeader
                employee={employee}
                onClose={onClose}
                onChangePhoto={
                  abilities.canChangePhoto
                    ? () => actions.changePhoto(employee)
                    : undefined
                }
              />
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
              <DetailSection title={EMPLOYEE.detail.assignment}>
                <DetailField
                  icon={MapPinIcon}
                  label={
                    employee.zones.length > 1
                      ? EMPLOYEE.detail.zones
                      : EMPLOYEE.detail.zone
                  }
                  value={formatEmployeeZones(employee.zones)}
                  noValue={EMPLOYEE.noZone}
                />
              </DetailSection>
              <EmployeeDetailAccount
                employee={employee}
                onCopyEmail={(value) =>
                  copyValue(value, EMPLOYEE.success.copyEmail)
                }
              />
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
