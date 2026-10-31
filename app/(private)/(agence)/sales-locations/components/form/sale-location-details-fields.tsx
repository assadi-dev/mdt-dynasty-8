"use client"

import type { Control, FieldPath, FieldValues } from "react-hook-form"

import { BO_FIELD, BO_SELECT } from "@/components/shared/Inputs/bo-field"
import { InputField } from "@/components/shared/Inputs/input-field"
import { SALE_LOCATION } from "@/constants/sale-location"
import {
  SALE_LOCATION_INVOICE_NUMBER_MAX_LENGTH,
  SALE_LOCATION_KEY_NUMBER_MAX_LENGTH,
} from "@/features/sale-locations/dto/schema"

import { KeyCountField } from "./key-count-field"
import { RichSelectField } from "./rich-select-field"
import { STATUS_OPTIONS } from "./status-options"

// Les quatre champs que la fenêtre d'ajout (étape 2) et celle de modification ont en commun, en deux lignes
// de deux : le statut et le n° de facture (facultatif) ; le nombre de clés et le numéro de la clé. Les
// champs du formulaire s'appellent `status`, `invoiceNumber`, `keyCount` et `keyNumber`.
export function SaleLocationDetailsFields<TValues extends FieldValues>({
  control,
}: {
  control: Control<TValues>
}) {
  const T = SALE_LOCATION.form
  const field = (name: string) => name as FieldPath<TValues>

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <RichSelectField
          control={control}
          name={field("status")}
          label={T.status.label}
          required
          options={STATUS_OPTIONS}
          {...BO_SELECT}
        />
        <InputField
          control={control}
          name={field("invoiceNumber")}
          label={T.invoiceNumber.label}
          placeholder={T.invoiceNumber.placeholder}
          maxLength={SALE_LOCATION_INVOICE_NUMBER_MAX_LENGTH}
          autoComplete="off"
          {...BO_FIELD}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <KeyCountField control={control} name={field("keyCount")} />
        <InputField
          control={control}
          name={field("keyNumber")}
          label={T.keyNumber.label}
          placeholder={T.keyNumber.placeholder}
          maxLength={SALE_LOCATION_KEY_NUMBER_MAX_LENGTH}
          autoComplete="off"
          required
          {...BO_FIELD}
        />
      </div>
    </>
  )
}
