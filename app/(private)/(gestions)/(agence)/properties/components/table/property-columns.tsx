import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

import { formatPrice } from "../../services/properties.utils"

const helper = createDataTableColumnHelper<Property>()

const T = PROPERTY.column

// Un prix à 0 : le mode de commercialisation du bien ne le comprend pas.
const price = (amount: number) =>
  amount > 0 ? formatPrice(amount) : PROPERTY.noValue

const yesNo = (value: boolean) => (value ? PROPERTY.yes : PROPERTY.no)

// Les colonnes de la maquette `ohrcM`, dans son ordre. L'id d'une colonne triable est un champ de
// `PROPERTY_SORT_FIELDS` (« Bien » se trie par nom) ; les autres déclarent `enableSorting: false`.
// « Bien » est verrouillée (jamais masquée) ; « Adresse » est masquée au premier affichage.
//
// Les cellules sont du texte simple pour l'instant : la vignette de couverture, la pastille de catégorie, les
// interrupteurs et le menu « ⋮ » viennent ensuite. Le type et la catégorie se lisent par leur id dans les
// listes de choix de la page (la liste ne rend que les ids). Les colonnes se construisent une fois par
// jeu de listes (`useMemo`) : une référence stable à TanStack Table.
export function createPropertyColumns({
  typeNames,
  categoryNames,
}: {
  typeNames: ReadonlyMap<string, string>
  categoryNames: ReadonlyMap<string, string>
}) {
  return helper.columns([
    helper.accessor("name", {
      header: T.property,
      enableHiding: false,
      meta: { label: T.property, cellClassName: "min-w-[200px] font-semibold" },
    }),
    helper.accessor("address", {
      header: T.address,
      enableSorting: false,
      meta: { label: T.address, cellClassName: "text-lux-muted" },
    }),
    helper.display({
      id: "type",
      header: T.type,
      enableSorting: false,
      meta: { label: T.type, cellClassName: "font-medium" },
      cell: ({ row }) => typeNames.get(row.original.typeId) ?? PROPERTY.noValue,
    }),
    helper.display({
      id: "category",
      header: T.category,
      enableSorting: false,
      meta: { label: T.category },
      cell: ({ row }) =>
        (row.original.categoryId &&
          categoryNames.get(row.original.categoryId)) ||
        PROPERTY.noValue,
    }),
    helper.accessor("rentalPrice", {
      header: T.rentalPrice,
      meta: {
        label: T.rentalPrice,
        cellClassName: "font-semibold tabular-nums",
      },
      cell: ({ getValue }) => price(getValue()),
    }),
    helper.accessor("salePrice", {
      header: T.salePrice,
      meta: { label: T.salePrice, cellClassName: "font-semibold tabular-nums" },
      cell: ({ getValue }) => price(getValue()),
    }),
    helper.accessor("isAvailable", {
      header: T.available,
      enableSorting: false,
      meta: { label: T.available },
      cell: ({ getValue }) => yesNo(getValue()),
    }),
    helper.accessor("isOnline", {
      header: T.online,
      enableSorting: false,
      meta: { label: T.online },
      cell: ({ getValue }) => yesNo(getValue()),
    }),
  ])
}
