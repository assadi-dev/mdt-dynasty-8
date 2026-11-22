"use client"

import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field"
import { MinusIcon, PlusIcon } from "lucide-react"
import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { FieldError } from "@/components/shared/Inputs/field-error"
import { FieldLabel } from "@/components/shared/Inputs/field-label"
import { BO_FIELD } from "@/components/shared/Inputs/bo-field"
import { TRANSACTION } from "@/constants/transaction"
import { TRANSACTION_KEY_COUNT_MAX } from "@/features/transactions/dto/schema"

const STEP_BUTTON =
  "grid h-full w-10 shrink-0 place-items-center text-muted-foreground outline-none hover:text-foreground focus-visible:text-gold disabled:cursor-not-allowed disabled:opacity-40"

// « Nombre de clés » (étape 2, maquette `bZR8z`) : un champ de 40 px avec − et + de part et d'autre, de 1 à
// 99. Les flèches du clavier et la saisie marchent aussi.
export function KeyCountField<TValues extends FieldValues>({
  control,
  name,
}: {
  control: Control<TValues>
  name: FieldPath<TValues>
}) {
  const T = TRANSACTION.form.keyCount
  const inputId = useId()
  const errorId = `${inputId}-error`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message

        return (
          <div className="flex flex-col gap-2">
            <FieldLabel
              htmlFor={inputId}
              required
              className={BO_FIELD.labelClassName}
              requiredClassName={BO_FIELD.requiredClassName}
            >
              {T.label}
            </FieldLabel>

            <NumberFieldPrimitive.Root
              id={inputId}
              name={field.name}
              value={field.value ?? null}
              min={1}
              max={TRANSACTION_KEY_COUNT_MAX}
              onValueChange={(next) => field.onChange(next)}
            >
              <NumberFieldPrimitive.Group
                data-invalid={!!message || undefined}
                className="flex h-10 items-center overflow-hidden rounded-[10px] border border-foreground/12 bg-background focus-within:border-ring/50 focus-within:shadow-lux-focus data-[invalid]:border-danger-text"
              >
                <NumberFieldPrimitive.Decrement
                  aria-label={T.decrease}
                  className={STEP_BUTTON}
                >
                  <MinusIcon aria-hidden="true" className="size-4" />
                </NumberFieldPrimitive.Decrement>
                <NumberFieldPrimitive.Input
                  aria-label={T.label}
                  aria-required
                  aria-invalid={!!message || undefined}
                  aria-describedby={message ? errorId : undefined}
                  onBlur={field.onBlur}
                  className="h-full min-w-0 flex-1 bg-transparent text-center text-[13px] font-semibold text-foreground tabular-nums outline-none"
                />
                <NumberFieldPrimitive.Increment
                  aria-label={T.increase}
                  className={STEP_BUTTON}
                >
                  <PlusIcon aria-hidden="true" className="size-4" />
                </NumberFieldPrimitive.Increment>
              </NumberFieldPrimitive.Group>
            </NumberFieldPrimitive.Root>

            <FieldError
              id={errorId}
              message={message}
              className={BO_FIELD.errorClassName}
            />
          </div>
        )
      }}
    />
  )
}
