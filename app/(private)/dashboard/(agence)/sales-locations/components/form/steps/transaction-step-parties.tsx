"use client"

import type { Control } from "react-hook-form"

import type { PropertyOption } from "@/features/properties/dto/schema"
import type { CreateTransactionDto } from "@/features/transactions/dto/schema"

import type {
  TaxChoice,
  TransactionClientChoice,
} from "../../../types/transaction"
import { ClientField } from "../client-field"
import { PropertyField } from "../property-field"
import { TaxField } from "../tax-field"

// Étape 1 — Client, bien et taxes (maquette `DKaWZ`) : le client (avec son téléphone, lu sur sa fiche), le
// bien immobilier disponible, puis les taxes au choix (aucune choisie).
export function TransactionStepParties({
  control,
  client,
  property,
  currentProperty,
  taxes,
  isTaxesPending,
  isTaxesError,
  onSelectClient,
  onSelectProperty,
}: {
  control: Control<CreateTransactionDto>
  client: TransactionClientChoice | null
  property: PropertyOption | null
  // Le bien de la transaction modifiée.
  currentProperty?: PropertyOption | null
  taxes: readonly TaxChoice[]
  isTaxesPending: boolean
  isTaxesError: boolean
  onSelectClient: (client: TransactionClientChoice | null) => void
  onSelectProperty: (property: PropertyOption | null) => void
}) {
  return (
    <div className="flex flex-col gap-5">
      <ClientField
        control={control}
        selected={client}
        onSelect={onSelectClient}
      />
      <PropertyField
        control={control}
        selected={property}
        current={currentProperty}
        onSelect={onSelectProperty}
      />
      <TaxField
        control={control}
        taxes={taxes}
        isPending={isTaxesPending}
        isError={isTaxesError}
      />
    </div>
  )
}
