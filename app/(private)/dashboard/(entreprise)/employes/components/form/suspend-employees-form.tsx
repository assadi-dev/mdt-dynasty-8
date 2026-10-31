"use client"

import { CirclePauseIcon, InfoIcon } from "lucide-react"
import { useMemo } from "react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { DatePickerField } from "@/components/shared/Inputs/date-picker-field"
import {
  LUX_DATE_PICKER,
  LUX_SWITCH,
  LUX_TEXTAREA,
} from "@/components/shared/Inputs/lux-field"
import { SwitchField } from "@/components/shared/Inputs/switch-field"
import { TextareaField } from "@/components/shared/Inputs/textarea-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { EMPLOYEE } from "@/constants/employee"
import { SUSPENSION_REASON_MAX_LENGTH } from "@/features/employees/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { useSuspendEmployeesForm } from "../../hooks/use-suspend-employees-form"
import { suspendDatePickerBounds } from "../../services/employees.utils"
import type { EmployeeAccountTarget } from "../../types/employee"

// Formulaire de la fenêtre « Suspendre », pour un employé (action de ligne) comme pour plusieurs
// (sélection) : l'interrupteur « Durée indéterminée », puis le début (aujourd'hui ou un jour passé) et
// la fin (aujourd'hui ou plus tard, jour compris), côte à côte dès `sm` et l'un sous l'autre en vue
// mobile ; durée indéterminée cochée, la fin est grisée. Le motif suit. Pendant l'envoi, la fenêtre ne
// se ferme pas (`useModalLock`).
export function SuspendEmployeesForm({
  employees,
  onSuccess,
}: {
  employees: EmployeeAccountTarget[]
  onSuccess: () => void
}) {
  const { form, submit, indefinite, isPending } = useSuspendEmployeesForm({
    employees,
    onSuccess,
  })
  useModalLock(isPending)
  const bounds = useMemo(() => suspendDatePickerBounds(), [])

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
        <RevealItem>
          <SwitchField
            control={form.control}
            name="indefinite"
            label={EMPLOYEE.suspend.indefinite}
            hint={EMPLOYEE.suspend.indefiniteHint}
            {...LUX_SWITCH}
          />
        </RevealItem>

        {/* Côte à côte dès `sm`, l'un sous l'autre en vue mobile. Durée indéterminée cochée, la fin est
            grisée (elle garde sa valeur) et son astuce disparaît. */}
        <RevealItem className="grid gap-5 sm:grid-cols-2">
          <DatePickerField
            control={form.control}
            name="startDate"
            label={EMPLOYEE.suspend.start}
            placeholder={EMPLOYEE.suspend.datePlaceholder}
            {...bounds.start}
            {...LUX_DATE_PICKER}
          />
          <DatePickerField
            control={form.control}
            name="endDate"
            label={EMPLOYEE.suspend.end}
            placeholder={
              indefinite
                ? EMPLOYEE.suspend.endIndefinite
                : EMPLOYEE.suspend.datePlaceholder
            }
            disabled={indefinite}
            {...bounds.end}
            {...LUX_DATE_PICKER}
          />
          {indefinite ? null : (
            <p className="text-xs text-lux-text-dim sm:col-span-2">
              {EMPLOYEE.suspend.endHint}
            </p>
          )}
        </RevealItem>

        <RevealItem>
          <TextareaField
            control={form.control}
            name="reason"
            label={EMPLOYEE.suspend.reason}
            placeholder={EMPLOYEE.suspend.reasonPlaceholder}
            maxLength={SUSPENSION_REASON_MAX_LENGTH}
            rows={3}
            {...LUX_TEXTAREA}
          />
        </RevealItem>

        <RevealItem>
          <p className="flex items-start gap-2 rounded-md border border-lux-gold/25 bg-lux-gold/8 px-3.5 py-2.5 text-xs text-lux-text-soft">
            <InfoIcon
              aria-hidden="true"
              className="mt-px size-3.5 shrink-0 text-lux-gold"
            />
            {employees.length > 1
              ? EMPLOYEE.suspend.noteMany
              : EMPLOYEE.suspend.note}
          </p>
        </RevealItem>
      </Reveal>

      <div className="flex sm:justify-end">
        <Button
          type="submit"
          disabled={isPending}
          className="h-10 rounded-md px-5 font-semibold"
        >
          {isPending ? <LoaderSpinner /> : <CirclePauseIcon />}
          {isPending
            ? EMPLOYEE.button.suspending
            : EMPLOYEE.button.submitSuspend}
        </Button>
      </div>
    </form>
  )
}
