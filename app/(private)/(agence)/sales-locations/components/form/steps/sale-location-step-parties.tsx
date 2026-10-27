"use client"

import type { Control } from "react-hook-form"

import type { Client } from "@/features/clients/dto/schema"
import type { Property } from "@/features/properties/dto/schema"
import type { CreateSaleLocationDto } from "@/features/sale-locations/dto/schema"
import type { Tax } from "@/features/taxes/dto/schema"

import { ClientField } from "../client-field"
import { PropertyField } from "../property-field"
import { TaxChecklist } from "../tax-checklist"

// Étape 1 — Client, bien et taxes (maquette `DKaWZ`) : le client (avec son téléphone, lu sur sa fiche), le
// bien immobilier disponible, puis les taxes au choix (aucune cochée).
export function SaleLocationStepParties({
  control,
  client,
  property,
  taxes,
  categoryNames,
  isTaxesPending,
  isTaxesError,
  onSelectClient,
  onSelectProperty,
}: {
  control: Control<CreateSaleLocationDto>
  client: Client | null
  property: Property | null
  taxes: readonly Tax[]
  categoryNames: ReadonlyMap<string, string>
  isTaxesPending: boolean
  isTaxesError: boolean
  onSelectClient: (client: Client | null) => void
  onSelectProperty: (property: Property | null) => void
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
        categoryNames={categoryNames}
        onSelect={onSelectProperty}
      />
      <TaxChecklist
        control={control}
        taxes={taxes}
        isPending={isTaxesPending}
        isError={isTaxesError}
      />
    </div>
  )
}
