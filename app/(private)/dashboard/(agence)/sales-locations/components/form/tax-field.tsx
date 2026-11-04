"use client"

import type { Control } from "react-hook-form"

import { formatSignedTaxValue } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/charges.utils"
import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { BO_MULTI_COMBOBOX } from "@/components/shared/Inputs/bo-field"
import {
  MultiComboboxField,
  type MultiComboboxFieldOption,
} from "@/components/shared/Inputs/multi-combobox-field"
import { TRANSACTION } from "@/constants/transaction"
import type { CreateTransactionDto } from "@/features/transactions/dto/schema"
import type { Tax } from "@/features/taxes/dto/schema"

const FRAME =
  "rounded-[10px] border border-lux-cream/12 bg-lux-ink px-3.5 py-3 text-[13px]"

// Une taxe dans la liste : son nom, sa description dessous et sa valeur à droite (« + 7 % », ou « + 500 $ »
// pour une taxe fixe). Une taxe s'ajoute toujours au prix.
const toOption = (tax: Tax): MultiComboboxFieldOption => ({
  value: tax.id,
  label: tax.name,
  description: tax.description,
  detail: formatSignedTaxValue(tax),
})

// « Taxes » (étape 1) : un champ à choix multiples avec recherche. Les taxes choisies sont des jetons, dans
// l'ordre où on les a choisies ; **aucune n'est choisie à l'ouverture**. Facultatif. Une taxe s'ajoute au prix
// après la marge. Sans taxe dans Marges et taxes, ou si la liste ne charge pas, le champ est remplacé par un message.
export function TaxField({
  control,
  taxes,
  isPending,
  isError,
}: {
  control: Control<CreateTransactionDto>
  taxes: readonly Tax[]
  isPending: boolean
  isError: boolean
}) {
  const T = TRANSACTION.form.taxes

  if (isPending) {
    return (
      <div className={`${FRAME} flex justify-center`}>
        <LoaderSpinner />
      </div>
    )
  }
  if (isError) {
    return (
      <p role="alert" className={`${FRAME} text-lux-alert-soft`}>
        {T.loadError}
      </p>
    )
  }
  if (taxes.length === 0) {
    return <p className={`${FRAME} text-lux-muted`}>{T.empty}</p>
  }

  return (
    <MultiComboboxField
      control={control}
      name="taxIds"
      label={T.label}
      labelAddon={
        <span className="text-[11px] font-normal text-lux-text-dim">
          {T.optional}
        </span>
      }
      placeholder={T.placeholder}
      emptyText={T.noResult}
      removeLabel={(option) => T.remove(option.label)}
      // Trois jetons au plus : au-delà, « +2 autres » (la fenêtre garde sa hauteur).
      maxVisibleChips={3}
      overflowLabel={T.more}
      hint={T.hint}
      options={taxes.map(toOption)}
      {...BO_MULTI_COMBOBOX}
    />
  )
}
