"use client"

import { PencilIcon, RotateCcwIcon } from "lucide-react"
import { useEffect, useId, useRef } from "react"
import { Controller, type Control } from "react-hook-form"

import { formatDollars } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/charges.utils"
import { BO_FIELD, BO_PRICE } from "@/components/shared/Inputs/bo-field"
import { FieldError } from "@/components/shared/Inputs/field-error"
import { FieldLabel } from "@/components/shared/Inputs/field-label"
import { NumberInput } from "@/components/shared/Inputs/number-input"
import { Button } from "@/components/ui/button"
import { TRANSACTION } from "@/constants/transaction"
import {
  PROPERTY_PRICE_MAX,
  type PropertyCommercialMode,
} from "@/features/properties/dto/schema"
import type { CreateTransactionDto } from "@/features/transactions/dto/schema"

const FRAME =
  "flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] border border-foreground/12 bg-background px-3.5 py-1.5"

// « Prix de base » (étape 2, maquette `bZR8z`) : le prix du bien selon le type choisi (le loyer d'une location,
// le prix de vente d'une vente), en 16/700, avec sa pastille d'origine (« Loyer du bien ») et « Modifier ».
// « Modifier » ouvre un champ pour un prix négocié ; « Reprendre le prix du bien » rétablit le prix du bien.
// Sans type choisi, le champ dit de le choisir : il n'y a pas de prix à montrer.
export function BasePriceField({
  control,
  mode,
  suggestedPrice,
  recordedPrice,
  isEditing,
  onEdit,
  onReset,
}: {
  control: Control<CreateTransactionDto>
  // La commercialisation du type choisi ; `null` : aucun type choisi.
  mode: Exclude<PropertyCommercialMode, "both"> | null
  // Le prix du bien pour ce type ; `null` sans type, ou quand il est inconnu.
  suggestedPrice: number | null
  // Le prix de la transaction modifiée : tant qu'il diffère de celui du bien, la pastille le dit « enregistré ».
  recordedPrice?: number
  isEditing: boolean
  onEdit: () => void
  onReset: () => void
}) {
  const T = TRANSACTION.form.basePrice
  const inputId = useId()
  const errorId = `${inputId}-error`
  const editRef = useRef<HTMLDivElement>(null)

  // « Modifier » remplace le bouton par le champ : le focus le suit, il ne retombe pas sur la page.
  useEffect(() => {
    if (isEditing) editRef.current?.querySelector("input")?.focus()
  }, [isEditing])

  return (
    <Controller
      control={control}
      name="basePrice"
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message
        const price = typeof field.value === "number" ? field.value : null
        // Le prix n'est pas celui du bien : c'est celui de la transaction, ou un prix saisi à la main.
        const isOwnPrice = price !== null && price !== suggestedPrice
        const source = isOwnPrice
          ? price === recordedPrice
            ? T.source.recorded
            : T.source.negotiated
          : mode
            ? T.source[mode]
            : null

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

            {mode === null ? (
              <p className={`${FRAME} text-[13px] text-muted-foreground`}>
                {T.noType}
              </p>
            ) : isEditing ? (
              <div ref={editRef} className="flex flex-wrap items-center gap-3">
                <div className="min-w-40 flex-1">
                  <NumberInput
                    {...BO_PRICE}
                    id={inputId}
                    name={field.name}
                    value={field.value ?? null}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    min={1}
                    max={PROPERTY_PRICE_MAX}
                    prefix="$"
                    aria-label={T.inputLabel}
                    aria-required
                    aria-describedby={message ? errorId : undefined}
                    invalid={!!message}
                  />
                </div>
                {suggestedPrice === null ? null : (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={onReset}
                    className="h-9 gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-muted-foreground hover:bg-foreground/8 hover:text-foreground"
                  >
                    <RotateCcwIcon aria-hidden="true" className="size-3.5" />
                    {T.reset}
                  </Button>
                )}
              </div>
            ) : (
              <div className={FRAME}>
                <output
                  id={inputId}
                  className="text-base font-bold text-foreground tabular-nums"
                >
                  {price === null ? TRANSACTION.noValue : formatDollars(price)}
                </output>
                {source ? (
                  <span className="rounded-full bg-foreground/8 px-2 py-1 text-[11px] leading-none font-semibold text-fg-2">
                    {source}
                  </span>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  onClick={onEdit}
                  className="ml-auto h-8 gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-gold hover:bg-tint/12 hover:text-gold"
                >
                  <PencilIcon aria-hidden="true" className="size-3.5" />
                  {T.edit}
                </Button>
              </div>
            )}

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
