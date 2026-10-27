import { SALE_LOCATION } from "@/constants/sale-location"
import type { Client } from "@/features/clients/dto/schema"
import type { PropertyOption } from "@/features/properties/dto/schema"
import type { CreateSaleLocationDto } from "@/features/sale-locations/dto/schema"
import type { Tax } from "@/features/taxes/dto/schema"
import type { TransactionType } from "@/features/transaction-types/dto/schema"
import { toFullName } from "@/lib/full-name"
import type { PriceBreakdown } from "@/lib/price-adjustment"

import { StatusBadge } from "../../table/sale-location-cells"
import { SaleLocationPriceBreakdown } from "../sale-location-price-breakdown"

// Une case des « Parties et transaction » : son titre en petites capitales, la valeur, et dessous ce qui la
// précise.
function Cell({
  label,
  value,
  detail,
}: {
  label: string
  value: React.ReactNode
  detail?: React.ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-[10px] border border-lux-cream/12 bg-lux-ink px-3.5 py-2.5">
      <dt className="text-[10.5px] font-semibold tracking-wider text-lux-muted uppercase">
        {label}
      </dt>
      <dd className="truncate text-[13px] font-semibold text-lux-cream">
        {value}
      </dd>
      {detail ? (
        <dd className="truncate text-[11.5px] text-lux-muted">{detail}</dd>
      ) : null}
    </div>
  )
}

function SectionTitle({
  id,
  children,
}: {
  id: string
  children: React.ReactNode
}) {
  return (
    <h3
      id={id}
      className="text-[11px] font-semibold tracking-wider text-lux-muted uppercase"
    >
      {children}
    </h3>
  )
}

// Étape 3 — Récapitulatif (maquette `IJQ5o`) : « Parties et transaction » en six cases (client, bien, vendeur,
// clés, statut, facture), puis le « Prix détaillé ». Le vendeur est toujours l'employé connecté (« Vous »).
export function SaleLocationStepSummary({
  values,
  client,
  property,
  type,
  taxes,
  breakdown,
  suggestedPrice,
}: {
  values: CreateSaleLocationDto
  client: Client
  property: PropertyOption
  type: TransactionType
  // Les taxes cochées, dans l'ordre du détail.
  taxes: readonly Tax[]
  breakdown: PriceBreakdown
  suggestedPrice: number | null
}) {
  const T = SALE_LOCATION.form.summary
  const source =
    breakdown.base === suggestedPrice
      ? T.baseSource[type.commercialMode]
      : T.baseSource.negotiated

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-labelledby="sale-location-summary-parties"
        className="flex flex-col gap-2.5"
      >
        <SectionTitle id="sale-location-summary-parties">
          {T.partiesTitle}
        </SectionTitle>
        <dl className="grid gap-2.5 sm:grid-cols-2">
          <Cell
            label={T.client}
            value={toFullName(client)}
            detail={client.phone || SALE_LOCATION.noValue}
          />
          <Cell label={T.property} value={property.name} detail={type.name} />
          <Cell label={T.seller} value={T.sellerYou} />
          <Cell
            label={T.keys}
            value={T.keysValue(values.keyCount ?? 1, values.keyNumber ?? "")}
          />
          <Cell
            label={T.status}
            value={<StatusBadge status={values.status ?? "ongoing"} />}
          />
          <Cell
            label={T.invoice}
            value={values.invoiceNumber?.trim() || T.noInvoice}
          />
        </dl>
      </section>

      <section
        aria-labelledby="sale-location-summary-price"
        className="flex flex-col gap-2.5"
      >
        <SectionTitle id="sale-location-summary-price">
          {T.priceTitle}
        </SectionTitle>
        <SaleLocationPriceBreakdown
          breakdown={breakdown}
          baseDetail={`${source} · ${property.name}`}
          margin={type}
          taxes={taxes}
        />
      </section>
    </div>
  )
}
