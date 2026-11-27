import type { CreateTransactionDto } from "@/features/transactions/dto/schema"

// Les trois étapes de la fenêtre d'ajout et de modification (maquette `DKaWZ`, `bZR8z`, `IJQ5o`) et les champs que « Suivant »
// valide à chacune : un seul schéma pour tout le formulaire (`createTransactionSchema`), validé par
// morceaux. Le récapitulatif n'a pas de champ : tout est déjà validé.
type TransactionStep = {
  id: "parties" | "transaction" | "summary"
  fields: readonly (keyof CreateTransactionDto)[]
}

export const TRANSACTION_STEPS = [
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
] as const satisfies readonly TransactionStep[]

export const TRANSACTION_STEP_COUNT = TRANSACTION_STEPS.length
