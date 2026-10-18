"use client"

import {
  ArrowDownWideNarrowIcon,
  ArrowUpNarrowWideIcon,
  CircleDotIcon,
  ListFilterIcon,
  type LucideIcon,
} from "lucide-react"

import { SearchField } from "@/components/shared/Inputs/search-field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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

// Les menus de la maquette : 38 px comme la recherche, fond `lux-surface-1`, icône à gauche.
const SELECT_TRIGGER =
  "gap-2 rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3 text-[12.5px] font-semibold text-lux-cream data-[size=default]:h-[38px] dark:bg-lux-surface-1 dark:hover:bg-lux-surface-3"

// Un menu de la barre : l'icône, la valeur choisie (ou `renderValue`) et la liste des choix.
function MenuSelect({
  label,
  icon: Icon,
  items,
  value,
  onValueChange,
  renderValue,
}: {
  label: string
  icon: LucideIcon
  items: { value: string; label: string }[]
  value: string
  onValueChange: (value: string) => void
  renderValue?: () => string
}) {
  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => next && onValueChange(next)}
    >
      <SelectTrigger aria-label={label} className={SELECT_TRIGGER}>
        <Icon aria-hidden="true" className="size-3.5 text-lux-muted" />
        <SelectValue>{renderValue}</SelectValue>
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="end"
        className="theme-lux ring-lux-cream/12"
      >
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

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
