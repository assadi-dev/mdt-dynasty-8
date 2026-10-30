"use client"

import { AwardIcon, InfoIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { LUX_SELECT } from "@/components/shared/Inputs/lux-field"
import { SelectField } from "@/components/shared/Inputs/select-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { GradeBadge } from "@/components/shared/Roles/grade-badge"
import { Button } from "@/components/ui/button"
import { EMPLOYEE } from "@/constants/employee"
import { useModalLock } from "@/hooks/use-modal-lock"

import { useChangeEmployeeRoleForm } from "../../hooks/use-change-employee-role-form"
import type { EmployeeAccountTarget } from "../../types/employee"

// Formulaire de la fenêtre « Attribuer un grade » : pour un seul employé, son grade actuel (en lecture
// seule) ; pour plusieurs, rien (la fenêtre les nomme). Puis
// la liste des grades que l'utilisateur peut donner, rappel sur les droits d'accès, puis un seul
// bouton « Confirmer » (la croix de la fenêtre la ferme). Pendant l'envoi, la fenêtre ne se ferme pas
// (`useModalLock`).
export function ChangeEmployeeRoleForm({
  employees,
  onSuccess,
}: {
  employees: EmployeeAccountTarget[]
  onSuccess: () => void
}) {
  const { form, submit, gradeOptions, isGradesReady, isPending } =
    useChangeEmployeeRoleForm({ employees, onSuccess })
  const single = employees.length === 1 ? employees[0] : null
  useModalLock(isPending)

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
        {single ? (
          <RevealItem className="flex items-center justify-between gap-3 rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3">
            <span className="text-sm text-lux-text-soft">
              {EMPLOYEE.changeRole.current}
            </span>
            <GradeBadge
              role={single.account?.role ?? null}
              emptyLabel={EMPLOYEE.noGrade}
            />
          </RevealItem>
        ) : null}

        <RevealItem>
          <SelectField
            control={form.control}
            name="roleId"
            label={EMPLOYEE.changeRole.next}
            placeholder={EMPLOYEE.form.gradePlaceholder}
            options={gradeOptions}
            disabled={!isGradesReady}
            required
            {...LUX_SELECT}
          />
        </RevealItem>

        <RevealItem>
          <p className="flex items-start gap-2 rounded-md border border-lux-gold/25 bg-lux-gold/8 px-3.5 py-2.5 text-xs text-lux-text-soft">
            <InfoIcon
              aria-hidden="true"
              className="mt-px size-3.5 shrink-0 text-lux-gold"
            />
            {EMPLOYEE.form.gradeNote}
          </p>
        </RevealItem>
      </Reveal>

      <div className="flex sm:justify-end">
        <Button
          type="submit"
          disabled={isPending}
          className="h-10 rounded-md px-5 font-semibold"
        >
          {isPending ? <LoaderSpinner /> : <AwardIcon />}
          {isPending
            ? EMPLOYEE.button.assigning
            : EMPLOYEE.button.submitChangeRole}
        </Button>
      </div>
    </form>
  )
}
