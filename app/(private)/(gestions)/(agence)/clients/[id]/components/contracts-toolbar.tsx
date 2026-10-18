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
  CONTRACT_KINDS,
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

const KIND_ITEMS = [ALL, ...CONTRACT_KINDS].map((value) => ({
  value,
  label: filters.kind[value as ContractKind | typeof ALL],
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
// type de contrat (Tous, Locations, Ventes, Prestiges), le tri par date de création (récents
// d'abord par défaut, ou anciens d'abord) et le statut (Tous, En cours, Terminé, Annulé).
export function ContractsToolbar({ list }: { list: ContractsList }) {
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
        items={KIND_ITEMS}
        value={list.kind ?? ALL}
        onValueChange={(value) =>
          list.setKind(value === ALL ? null : (value as ContractKind))
        }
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
