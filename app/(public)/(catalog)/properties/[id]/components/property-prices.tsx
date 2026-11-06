import { CATALOG } from "@/constants/catalog"
import type { CatalogPropertyPrices } from "@/features/properties/dto/schema"
import { formatPrice } from "@/lib/property-format"

const TEXTS = CATALOG.property.prices

// Les prix du bien, sous la galerie (maquette `HJoQI`) : le prix de vente en grand et le loyer en petit dessous ; un bien
// qui n'est qu'en location a son loyer en grand. Un prix que le mode ne comprend pas arrive à `null` (la projection ne
// l'expose pas) : il n'est pas affiché. Rien du tout sans prix.
export function PropertyPrices({ prices }: { prices: CatalogPropertyPrices }) {
  const main =
    prices.sale !== null
      ? { label: TEXTS.sale, amount: prices.sale }
      : prices.rental !== null
        ? { label: TEXTS.rental, amount: prices.rental }
        : null
  if (!main) return null
  const secondary = prices.sale !== null ? prices.rental : null

  return (
    <dl
      data-catalog-prices
      aria-label={TEXTS.label}
      className="flex flex-col gap-2"
    >
      <div className="flex flex-col gap-2">
        <dt className="flex items-center gap-2 font-lux-body text-[12px] text-lux-text-soft">
          <span aria-hidden className="size-1.5 rounded-xs bg-lux-gold" />
          {main.label}
        </dt>
        <dd className="font-lux text-[36px] leading-none font-normal text-lux-cream tabular-nums">
          {formatPrice(main.amount)}
        </dd>
      </div>
      {secondary !== null && (
        <div className="flex items-center gap-2 font-lux-body text-[12px] text-lux-muted">
          <dt>{TEXTS.rental}</dt>
          <span aria-hidden>·</span>
          <dd className="tabular-nums">{formatPrice(secondary)}</dd>
        </div>
      )}
    </dl>
  )
}
