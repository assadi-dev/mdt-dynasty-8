"use client"

import type { Control } from "react-hook-form"

import { CommercialModeBadge } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/components/table/margin-cells"
import { OPERATOR_TONES } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/components/charge-tone"
import { formatSignedPercent } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/services/charges.utils"
import { BO_SELECT } from "@/components/shared/Inputs/bo-field"
import { TRANSACTION } from "@/constants/transaction"
import type { CreateTransactionDto } from "@/features/transactions/dto/schema"
import { cn } from "@/lib/utils"

import type { TransactionTypeChoice } from "../../../types/transaction"
import { BasePriceField } from "../base-price-field"
import { RichSelectField, type RichSelectOption } from "../rich-select-field"
import { TransactionDetailsFields } from "../transaction-details-fields"
import { TransactionTotalCard } from "../transaction-total-card"

// Un type de transaction : son nom, puis les pastilles « Location » et « + 10 % » (le pourcentage dans la
// couleur de son sens, avec son signe).
function toTypeOption(type: TransactionTypeChoice): RichSelectOption {
  return {
    value: type.id,
    label: type.name,
    content: (
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate">{type.name}</span>
        <CommercialModeBadge commercialMode={type.commercialMode} />
        <span
          className={cn(
            "text-[12px] font-semibold tabular-nums",
            OPERATOR_TONES[type.operator].text
          )}
        >
          {formatSignedPercent(type.value, type.operator)}
        </span>
      </span>
    ),
  }
}

// Étape 2 — Transaction (maquette `bZR8z`) : le type (seuls ceux que le bien accepte), le prix de base, puis
// le statut et le n° de facture côte à côte, le nombre de clés et le numéro de la clé côte à côte, enfin le
// prix total (ajouté à la maquette).
export function TransactionStepTransaction({
  control,
  hasProperty,
  compatibleTypes,
  type,
  suggestedPrice,
  recordedPrice,
  total,
  isEditingPrice,
  isTypesPending,
  isTypesError,
  onSelectType,
  onEditPrice,
  onResetPrice,
}: {
  control: Control<CreateTransactionDto>
  hasProperty: boolean
  // Les types que le bien choisi accepte ; vide sans bien.
  compatibleTypes: readonly TransactionTypeChoice[]
  // Le type choisi.
  type: TransactionTypeChoice | undefined
  suggestedPrice: number | null
  // Le prix de la transaction modifiée.
  recordedPrice?: number
  // Le prix total (marge et taxes comprises) ; `null` tant qu'il n'y a pas de prix.
  total: number | null
  isEditingPrice: boolean
  isTypesPending: boolean
  isTypesError: boolean
  onSelectType: (id: string) => void
  onEditPrice: () => void
  onResetPrice: () => void
}) {
  const T = TRANSACTION.form
  const typeHint = isTypesError
    ? T.transactionType.loadError
    : !hasProperty
      ? T.transactionType.noProperty
      : compatibleTypes.length === 0 && !isTypesPending
        ? T.transactionType.none
        : T.transactionType.hint

  return (
    <div className="flex flex-col gap-5">
      <RichSelectField
        control={control}
        name="transactionTypeId"
        label={T.transactionType.label}
        placeholder={T.transactionType.placeholder}
        required
        disabled={!hasProperty || compatibleTypes.length === 0}
        options={compatibleTypes.map(toTypeOption)}
        onValueChange={onSelectType}
        hint={typeHint}
        {...BO_SELECT}
      />

      <BasePriceField
        control={control}
        mode={type?.commercialMode ?? null}
        suggestedPrice={suggestedPrice}
        recordedPrice={recordedPrice}
        isEditing={isEditingPrice}
        onEdit={onEditPrice}
        onReset={onResetPrice}
      />

      <TransactionDetailsFields control={control} />

      <TransactionTotalCard total={total} />
    </div>
  )
}
