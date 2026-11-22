import { KeyRoundIcon } from "lucide-react"

import { TRANSACTION } from "@/constants/transaction"
import type {
  Transaction,
  TransactionStatus,
} from "@/features/transactions/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"
import { formatPrice } from "@/lib/property-format"
import { cn } from "@/lib/utils"

import {
  formatSaleDate,
  formatSaleTime,
} from "../../services/transactions.utils"
import { STATUS_TONES } from "./transaction-tone"

const SECONDARY = "text-[12px] font-normal text-muted-foreground"

// Une cellule sans valeur : « — » en `lux-text-disabled`.
const NoValue = () => (
  <span className="font-normal text-disabled">
    {TRANSACTION.noValue}
  </span>
)

// Deux lignes, comme la maquette `QJktN` : la valeur, puis ce qui la précise en plus discret.
function TwoLines({
  primary,
  secondary,
}: {
  primary: React.ReactNode
  secondary: React.ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[13.5px] font-semibold text-foreground">
        {primary}
      </span>
      <span className={SECONDARY}>{secondary}</span>
    </div>
  )
}

// Le bien et, dessous, sa catégorie (« — » sans catégorie).
export function PropertyCell({ transaction }: { transaction: Transaction }) {
  return (
    <TwoLines
      primary={transaction.property.name}
      secondary={transaction.property.category}
    />
  )
}

// Le total, et dessous le mode de commercialisation de la transaction : « Location » ou « Vente ». Le secteur (celui de
// la marge) ne s'écrit plus ici : il se filtre (« Secteur » du panneau « Filtres »), comme le type de la transaction
// (le nom de la marge figée, « Location LS »).
export function PriceCell({ transaction }: { transaction: Transaction }) {
  return (
    <TwoLines
      primary={formatPrice(transaction.total)}
      secondary={TRANSACTION.form.commercialMode[transaction.commercialMode]}
    />
  )
}

// « Prénom Nom » et, dessous, son téléphone (« — » sans numéro).
export function ClientCell({ transaction }: { transaction: Transaction }) {
  return (
    <TwoLines
      primary={toFullName(transaction.client)}
      secondary={transaction.client.phone ?? TRANSACTION.noValue}
    />
  )
}

// Le vendeur : ses initiales dans un rond, puis « Prénom Nom ».
export function SellerCell({ transaction }: { transaction: Transaction }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-[26px] shrink-0 place-items-center rounded-full bg-primary/16 text-[10px] font-bold text-gold"
      >
        {toInitials(transaction.seller)}
      </span>
      <span className="text-[13px] font-normal text-foreground">
        {toFullName(transaction.seller)}
      </span>
    </div>
  )
}

// Le numéro de la clé, dans une pastille avec l'icône clé.
export function KeyNumberCell({ transaction }: { transaction: Transaction }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-foreground/12 bg-foreground/8 px-2 py-1 text-[12px] font-semibold text-foreground tabular-nums">
      <KeyRoundIcon aria-hidden="true" className="size-3 text-muted-foreground" />
      {transaction.keyNumber}
    </span>
  )
}

export function InvoiceCell({ transaction }: { transaction: Transaction }) {
  return transaction.invoiceNumber ? (
    <span className="text-[13px] font-normal text-foreground">
      {transaction.invoiceNumber}
    </span>
  ) : (
    <NoValue />
  )
}

// La date, et dessous l'heure.
export function DateCell({ transaction }: { transaction: Transaction }) {
  return (
    <TwoLines
      primary={formatSaleDate(transaction.createdAt)}
      secondary={formatSaleTime(transaction.createdAt)}
    />
  )
}

// La pastille du statut : un point et le mot, dans la couleur du statut.
export function StatusBadge({ status }: { status: TransactionStatus }) {
  const tone = STATUS_TONES[status]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[5px] text-[12px] leading-none font-semibold",
        tone.soft,
        tone.text
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", tone.dot)}
      />
      {TRANSACTION.status[status]}
    </span>
  )
}
