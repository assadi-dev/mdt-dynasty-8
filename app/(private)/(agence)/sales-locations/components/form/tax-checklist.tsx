"use client"

import { useId } from "react"
import { Controller, type Control } from "react-hook-form"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { FieldError } from "@/components/shared/Inputs/field-error"
import { Checkbox } from "@/components/ui/checkbox"
import { SALE_LOCATION } from "@/constants/sale-location"
import type { CreateSaleLocationDto } from "@/features/sale-locations/dto/schema"
import type { Tax } from "@/features/taxes/dto/schema"
import { cn } from "@/lib/utils"

import { formatSignedPercent } from "@/app/(private)/(entreprise)/charges/services/charges.utils"

// Une taxe cochée passe à l'or (fond pâle, taux, case) ; les autres restent sur le fond du champ.
const ROW =
  "flex cursor-pointer items-center gap-3 px-3.5 py-3 transition-colors hover:bg-lux-surface-3 has-[[data-checked]]:bg-lux-gold/12 has-[:focus-visible]:shadow-[inset_0_0_0_1px_var(--lux-gold)]"
const BOX =
  "border-lux-cream/30 bg-transparent data-checked:border-lux-gold data-checked:bg-lux-gold data-checked:text-lux-ink dark:bg-transparent dark:data-checked:bg-lux-gold"

// « Taxes » (étape 1, maquette `DKaWZ`) : une liste encadrée, une ligne par taxe de Charges (case, nom,
// description, « + 7 % » à droite). **Aucune cochée à l'ouverture** : l'employé choisit celles qui
// s'appliquent. Facultatif. Une taxe s'ajoute toujours au prix, après la marge.
export function TaxChecklist({
  control,
  taxes,
  isPending,
  isError,
}: {
  control: Control<CreateSaleLocationDto>
  taxes: readonly Tax[]
  isPending: boolean
  isError: boolean
}) {
  const T = SALE_LOCATION.form.taxes
  const labelId = useId()
  const errorId = useId()

  return (
    <Controller
      control={control}
      name="taxIds"
      render={({ field, fieldState }) => {
        const checked: string[] = field.value ?? []
        const message = fieldState.error?.message
        const toggle = (id: string, on: boolean) =>
          field.onChange(
            on ? [...checked, id] : checked.filter((taxId) => taxId !== id)
          )

        return (
          <div className="flex flex-col gap-2">
            <span
              id={labelId}
              className="flex items-center gap-1.5 text-xs font-medium text-lux-muted"
            >
              {T.label}
              <span className="font-normal text-lux-text-dim">
                {T.optional}
              </span>
            </span>

            {isPending ? (
              <div className="flex justify-center rounded-xl border border-lux-cream/12 bg-lux-ink py-5">
                <LoaderSpinner />
              </div>
            ) : isError ? (
              <p
                role="alert"
                className="rounded-xl border border-lux-cream/12 bg-lux-ink px-3.5 py-4 text-[13px] text-lux-alert-soft"
              >
                {T.loadError}
              </p>
            ) : taxes.length === 0 ? (
              <p className="rounded-xl border border-lux-cream/12 bg-lux-ink px-3.5 py-4 text-[13px] text-lux-muted">
                {T.empty}
              </p>
            ) : (
              <ul
                aria-labelledby={labelId}
                aria-describedby={message ? errorId : undefined}
                className="divide-y divide-lux-cream/12 overflow-hidden rounded-xl border border-lux-cream/12 bg-lux-ink"
              >
                {taxes.map((tax) => {
                  const isChecked = checked.includes(tax.id)
                  return (
                    <li key={tax.id}>
                      <label className={ROW}>
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={(on) => toggle(tax.id, on)}
                          onBlur={field.onBlur}
                          className={BOX}
                        />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-[13px] font-semibold text-lux-cream">
                            {tax.name}
                          </span>
                          {tax.description ? (
                            <span className="truncate text-[11.5px] text-lux-muted">
                              {tax.description}
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            "shrink-0 text-[13px] font-semibold tabular-nums",
                            isChecked ? "text-lux-gold" : "text-lux-muted"
                          )}
                        >
                          {formatSignedPercent(tax.value, "increase")}
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            )}

            {taxes.length > 0 ? (
              <p className="text-[11px] leading-[13px] text-lux-muted">
                {T.hint}
              </p>
            ) : null}

            <FieldError
              id={errorId}
              message={message}
              className="text-lux-alert-soft"
            />
          </div>
        )
      }}
    />
  )
}
