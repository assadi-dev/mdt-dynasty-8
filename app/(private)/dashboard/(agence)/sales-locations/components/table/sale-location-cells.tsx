import { KeyRoundIcon } from "lucide-react"

import { SALE_LOCATION } from "@/constants/sale-location"
import type {
  SaleLocation,
  SaleLocationStatus,
} from "@/features/sale-locations/dto/schema"
import { toFullName, toInitials } from "@/lib/full-name"
import { formatPrice } from "@/lib/property-format"
import { cn } from "@/lib/utils"

import {
  formatSaleDate,
  formatSaleTime,
} from "../../services/sale-locations.utils"
import { STATUS_TONES } from "./sale-location-tone"

const SECONDARY = "text-[12px] font-normal text-lux-muted"

// Une cellule sans valeur : « — » en `lux-text-disabled`.
const NoValue = () => (
  <span className="font-normal text-lux-text-disabled">
    {SALE_LOCATION.noValue}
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
      <span className="text-[13.5px] font-semibold text-lux-cream">
        {primary}
      </span>
      <span className={SECONDARY}>{secondary}</span>
    </div>
  )
}

// Le bien et, dessous, sa catégorie (« — » sans catégorie).
export function PropertyCell({ saleLocation }: { saleLocation: SaleLocation }) {
  return (
    <TwoLines
      primary={saleLocation.property.name}
      secondary={saleLocation.property.category ?? SALE_LOCATION.noValue}
    />
  )
}

// Le total, et dessous le type de la transaction (le nom de la marge figée : « Location LS »).
export function PriceCell({ saleLocation }: { saleLocation: SaleLocation }) {
  return (
    <TwoLines
      primary={formatPrice(saleLocation.total)}
      secondary={saleLocation.margin.name}
    />
  )
}

// « Prénom Nom » et, dessous, son téléphone (« — » sans numéro).
export function ClientCell({ saleLocation }: { saleLocation: SaleLocation }) {
  return (
    <TwoLines
      primary={toFullName(saleLocation.client)}
      secondary={saleLocation.client.phone ?? SALE_LOCATION.noValue}
    />
  )
}

// Le vendeur : ses initiales dans un rond, puis « Prénom Nom ».
export function SellerCell({ saleLocation }: { saleLocation: SaleLocation }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-[26px] shrink-0 place-items-center rounded-full bg-lux-gold/16 text-[10px] font-bold text-lux-gold"
      >
        {toInitials(saleLocation.seller)}
      </span>
      <span className="text-[13px] font-normal text-lux-cream">
        {toFullName(saleLocation.seller)}
      </span>
    </div>
  )
}

// Le numéro de la clé, dans une pastille avec l'icône clé.
export function KeyNumberCell({
  saleLocation,
}: {
  saleLocation: SaleLocation
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-lux-cream/12 bg-lux-cream/8 px-2 py-1 text-[12px] font-semibold text-lux-cream tabular-nums">
      <KeyRoundIcon aria-hidden="true" className="size-3 text-lux-muted" />
      {saleLocation.keyNumber}
    </span>
  )
}

export function InvoiceCell({ saleLocation }: { saleLocation: SaleLocation }) {
  return saleLocation.invoiceNumber ? (
    <span className="text-[13px] font-normal text-lux-cream">
      {saleLocation.invoiceNumber}
    </span>
  ) : (
    <NoValue />
  )
}

// La date, et dessous l'heure.
export function DateCell({ saleLocation }: { saleLocation: SaleLocation }) {
  return (
    <TwoLines
      primary={formatSaleDate(saleLocation.createdAt)}
      secondary={formatSaleTime(saleLocation.createdAt)}
    />
  )
}

// La pastille du statut : un point et le mot, dans la couleur du statut.
export function StatusBadge({ status }: { status: SaleLocationStatus }) {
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
      {SALE_LOCATION.status[status]}
    </span>
  )
}
