import { cn } from "cn"

import { CATALOG } from "@/constants/catalog"
import type {
  CatalogPropertyDetail,
  CatalogPropertyStorage,
} from "@/features/properties/dto/schema"
import { formatPrice } from "@/lib/property-format"

const TEXTS = CATALOG.property.summary
const PRICES = CATALOG.property.prices
const HEADING_ID = "fiche-bien-resume"

const CAPACITY_FORMAT = new Intl.NumberFormat("fr-FR")

function storageLabel({ type, capacity }: CatalogPropertyStorage) {
  if (type === "none") return TEXTS.storageNone
  if (type === "chest" && capacity !== null) {
    return TEXTS.storageCapacity(CAPACITY_FORMAT.format(capacity))
  }
  return TEXTS.storageOnRequest
}

// La carte « Résumé du bien » (maquette `HJoQI`) : sa disponibilité, ses prix (seulement ceux que son mode comprend) et sa
// taille de stockage.
export function PropertySummary({
  property: { status, prices, storage },
  className,
}: {
  property: Pick<CatalogPropertyDetail, "status" | "prices" | "storage">
  className?: string
}) {
  const rows = [
    {
      key: "availability",
      label: TEXTS.availability,
      value: status === "available" ? TEXTS.available : TEXTS.unavailable,
      // Écrit en casse normale, passé en majuscules par CSS : un lecteur d'écran ne l'épelle pas.
      className: "uppercase",
    },
    ...(prices.sale === null
      ? []
      : [
          {
            key: "sale",
            label: PRICES.sale,
            value: formatPrice(prices.sale),
            className: "tabular-nums",
          },
        ]),
    ...(prices.rental === null
      ? []
      : [
          {
            key: "rental",
            label: PRICES.rental,
            value: formatPrice(prices.rental),
            className: "tabular-nums",
          },
        ]),
    {
      key: "storage",
      label: TEXTS.storage,
      value: storageLabel(storage),
      className: "",
    },
  ]

  return (
    <section
      data-catalog-section="summary"
      aria-labelledby={HEADING_ID}
      className={cn(
        "flex flex-col gap-6 rounded-lg border border-lux-gold/20 bg-lux-surface-1 p-6",
        className
      )}
    >
      <h2
        id={HEADING_ID}
        className="font-lux text-[22px] leading-tight font-normal text-lux-cream"
      >
        {TEXTS.title}
      </h2>
      <dl className="flex flex-col gap-3.5">
        {rows.map((row) => (
          <div
            key={row.key}
            className="flex items-baseline justify-between gap-4 font-lux-body text-[13px]"
          >
            <dt className="text-lux-muted">{row.label}</dt>
            <dd
              className={cn(
                "text-right font-semibold text-lux-cream",
                row.className
              )}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
