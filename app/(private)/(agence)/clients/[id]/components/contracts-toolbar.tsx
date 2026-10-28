"use client"

import {
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  CircleDotIcon,
  ListFilterIcon,
} from "lucide-react"

import { SearchField } from "@/components/shared/Inputs/search-field"
import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { CLIENT_CONTRACT } from "@/constants/client-contract"
import { ORDER_DIRECTIONS } from "@/core/params"

import type { useClientContractsList } from "../hooks/use-client-contracts-list"
import {
  CONTRACT_MODES,
  CONTRACT_STATUS_FILTERS,
  type ContractKind,
  type ContractStatusFilter,
} from "../types/contract"

type ContractsList = ReturnType<typeof useClientContractsList>
type OrderDirection = (typeof ORDER_DIRECTIONS)[number]

// « Tous les types » et « Tous les statuts » ne sont pas des valeurs du modèle : dans le menu, une
// valeur à part ; dans l'URL, le paramètre absent.
const ALL = "all"

const { filters, search } = CLIENT_CONTRACT

// Les locations et les ventes, puis (ajoutés à l'affichage) les types de bien de la base.
const MODE_ITEMS = [ALL, ...CONTRACT_MODES].map((value) => ({
  value,
  label: filters.kind[value as (typeof CONTRACT_MODES)[number] | typeof ALL],
}))
const STATUS_ITEMS = [ALL, ...CONTRACT_STATUS_FILTERS].map((value) => ({
  value,
  label: filters.status[value as ContractStatusFilter | typeof ALL],
}))
const SORT_ITEMS = ORDER_DIRECTIONS.map((value) => ({
  value,
  label: filters.sort[value],
}))

// La barre de la vue Contrats (maquette « BO Client Détail V4 - Bento ») : la recherche, puis le
// type de contrat (Tous, Locations, Ventes, puis chaque type de bien disponible : Appartement, Garage,
// Prestige Sud…, lus dans `property_types`), le tri par date de création (récents d'abord par défaut, ou
// anciens d'abord) et le statut (Tous, puis les cinq statuts des locations et ventes).
export function ContractsToolbar({ list }: { list: ContractsList }) {
  const kindItems = [
    ...MODE_ITEMS,
    ...list.propertyTypes.map((type) => ({
      value: type.id,
      label: type.name,
    })),
  ]
  // Un type qui n'est (pas encore, ou plus) dans la liste ne montre jamais son identifiant.
  const kindLabel =
    kindItems.find((item) => item.value === list.kind)?.label ??
    CLIENT_CONTRACT.list.unknownType

  return (
    <div className="flex flex-wrap items-center gap-3">
      <SearchField
        value={list.search}
        onChange={list.setSearch}
        label={search.label}
        placeholder={search.placeholder}
        className="min-w-48 flex-1 basis-48"
      />

      <MenuSelect
        label={filters.kind.label}
        icon={ListFilterIcon}
        items={kindItems}
        value={list.kind ?? ALL}
        onValueChange={(value) =>
          list.setKind(value === ALL ? null : (value as ContractKind))
        }
        renderValue={list.kind ? () => kindLabel : undefined}
      />

      {/* Le critère reste « Date de création » ; l'icône dit le sens, le menu le détaille. */}
      <MenuSelect
        label={filters.sort.label}
        icon={
          list.orderDirection === "asc"
            ? ArrowUpNarrowWideIcon
            : ArrowDownWideNarrowIcon
        }
        items={SORT_ITEMS}
        value={list.orderDirection}
        onValueChange={(value) =>
          list.setOrderDirection(value as OrderDirection)
        }
        renderValue={() => filters.sort.value}
      />

      <MenuSelect
        label={filters.status.label}
        icon={CircleDotIcon}
        items={STATUS_ITEMS}
        value={list.status ?? ALL}
        onValueChange={(value) =>
          list.setStatus(value === ALL ? null : (value as ContractStatusFilter))
        }
      />
    </div>
  )
}
