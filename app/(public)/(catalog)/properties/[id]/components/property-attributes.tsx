import { Sofa, Vault } from "lucide-react"

import { AttributePill } from "@/app/(public)/catalog/components/attribute-pill"
import { CATALOG } from "@/constants/catalog"
import type {
  CatalogPropertyDetail,
  CatalogPropertyStorage,
} from "@/features/properties/dto/schema"

const TEXTS = CATALOG.selection
const CAPACITY_FORMAT = new Intl.NumberFormat("fr-FR")

// Le texte de la pastille du coffre, `null` quand il n'y a rien à dire : sans coffre, ou avec un coffre sans capacité.
function chestLabel({ type, capacity }: CatalogPropertyStorage) {
  if (type === "onRequest") return TEXTS.chestOnRequest
  if (type === "chest" && capacity) {
    return TEXTS.chest(CAPACITY_FORMAT.format(capacity))
  }
  return null
}

// Les pastilles sous les prix (maquette `HJoQI`) : « Meublé », puis le coffre. **Une pastille n'existe que si son
// information existe** : ni « Non meublé » ni « Pas de coffre » (que le « Résumé du bien » indique déjà). Rien du tout sans
// pastille : pas de liste vide.
export function PropertyAttributes({
  property: { isFurnished, storage },
}: {
  property: Pick<CatalogPropertyDetail, "isFurnished" | "storage">
}) {
  const chest = chestLabel(storage)
  if (!isFurnished && !chest) return null

  return (
    <ul data-catalog-attributes className="flex flex-wrap items-center gap-2.5">
      {isFurnished && (
        <li>
          <AttributePill icon={Sofa}>{TEXTS.furnished}</AttributePill>
        </li>
      )}
      {chest && (
        <li>
          <AttributePill icon={Vault}>{chest}</AttributePill>
        </li>
      )}
    </ul>
  )
}
