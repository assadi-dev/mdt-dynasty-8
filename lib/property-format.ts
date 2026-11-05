import { PROPERTY } from "@/constants/property"

// « $4 500 » : un prix en dollars, les milliers séparés par une espace. Un prix à 0 est « non concerné » (le
// mode de commercialisation ne le comprend pas) : l'appelant l'écrit autrement, jamais « $0 ».
const PRICE_FORMAT = new Intl.NumberFormat("fr-FR")
export const formatPrice = (amount: number) =>
  `${PROPERTY.form.currency}${PRICE_FORMAT.format(amount)}`

// Le secteur d'un bien, lu dans son adresse : ce qui suit la dernière virgule
// (« 4 Vespucci Boulevard, Del Perro » → « Del Perro »). Sans virgule, l'adresse entière : une
// adresse tapée à la main s'affiche dans l'aperçu telle quelle. L'adresse est facultative : sans elle, rien (`""`).
export function toSector(address: string | null | undefined) {
  if (!address) return ""
  const comma = address.lastIndexOf(",")
  return (comma === -1 ? address : address.slice(comma + 1)).trim()
}
