import type { CreateSaleLocationDto } from "@/features/sale-locations/dto/schema"

// Les trois étapes de la fenêtre d'ajout (maquette `DKaWZ`, `bZR8z`, `IJQ5o`) et les champs que « Suivant »
// valide à chacune : un seul schéma pour tout le formulaire (`createSaleLocationSchema`), validé par
// morceaux. Le récapitulatif n'a pas de champ : tout est déjà validé.
type SaleLocationStep = {
  id: "parties" | "transaction" | "summary"
  fields: readonly (keyof CreateSaleLocationDto)[]
}

export const SALE_LOCATION_STEPS = [
  { id: "parties", fields: ["clientId", "propertyId", "taxIds"] },
  {
    id: "transaction",
    fields: [
      "transactionTypeId",
      "basePrice",
      "status",
      "invoiceNumber",
      "keyCount",
      "keyNumber",
    ],
  },
  { id: "summary", fields: [] },
] as const satisfies readonly SaleLocationStep[]

export const SALE_LOCATION_STEP_COUNT = SALE_LOCATION_STEPS.length
