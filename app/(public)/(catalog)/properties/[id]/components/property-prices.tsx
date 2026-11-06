import { CATALOG } from "@/constants/catalog"
import type { CatalogPropertyPrices } from "@/features/properties/dto/schema"
import { formatPrice } from "@/lib/property-format"

const TEXTS = CATALOG.property.prices

// Les prix dans leur ordre d'affichage : le loyer, puis la vente.
const PRICE_KINDS = [
  "rental",
  "sale",
] as const satisfies readonly (keyof CatalogPropertyPrices)[]

// Les prix du bien selon son mode de commercialisation : le loyer, le prix de vente, ou les deux. Un prix que le mode ne
// comprend pas arrive à `null` (la projection ne l'expose pas) : il n'est pas affiché. Rien du tout sans prix.
//
// **À confirmer sur la maquette `HJoQI`** (la V1 les montrait, la note `r7JYm` attend un « prix mensuel ») : ce composant
// est isolé pour pouvoir les retirer d'un coup (le supprimer, retirer `aside` de `PropertyHeader` et le champ `prices` de
// la projection). Une liste de définitions : « Location — $4 500 ».
export function PropertyPrices({ prices }: { prices: CatalogPropertyPrices }) {
  const rows = PRICE_KINDS.flatMap((key) => {
    const amount = prices[key]
    return amount === null ? [] : [{ key, label: TEXTS[key], amount }]
  })
  if (rows.length === 0) return null

  return (
    <dl
      data-catalog-prices
      aria-label={TEXTS.label}
      className="flex flex-wrap gap-x-10 gap-y-4 lg:justify-end lg:pb-2"
    >
      {rows.map((row) => (
        <div key={row.key} className="flex flex-col gap-1.5 lg:items-end">
          <dt className="font-lux-body text-[11px] tracking-[0.32em] text-lux-text-soft uppercase">
            {row.label}
          </dt>
          <dd className="font-lux text-[36px] leading-none font-light text-lux-gold tabular-nums">
            {formatPrice(row.amount)}
          </dd>
        </div>
      ))}
    </dl>
  )
}
