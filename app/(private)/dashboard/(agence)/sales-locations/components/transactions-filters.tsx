"use client"

import { SlidersHorizontalIcon, XIcon } from "lucide-react"
import { useMemo, useState } from "react"

import { useZoneOptions } from "@/app/(private)/dashboard/(entreprise)/margin-and-taxes/hooks/use-zone-options"
import { FilterMultiSelect } from "@/components/shared/Inputs/filter-multi-select"
import { FilterSelect } from "@/components/shared/Inputs/filter-select"
import type { SelectFieldOption } from "@/components/shared/Inputs/select-field"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { TRANSACTION } from "@/constants/transaction"
import { TRANSACTION_TYPE_NO_ZONE } from "@/features/transaction-types/dto/schema"
import { TRANSACTION_STATUSES } from "@/features/transactions/dto/schema"
import { cn } from "@/lib/utils"

import type { TransactionFilters } from "../types/transaction"

// Le bouton « Filtres » de la barre d'outils : même gabarit que « Colonnes » ; ouvert, fond et contour or.
const TRIGGER =
  "h-[38px] gap-2 max-sm:w-full rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3.5 text-[13px] font-medium text-lux-cream hover:bg-lux-cream/8 data-popup-open:border-lux-gold data-popup-open:bg-lux-gold/16 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8 dark:data-popup-open:border-lux-gold dark:data-popup-open:bg-lux-gold/16"

// Des filtres s'appliquent (panneau fermé) : le bouton prend le fond or léger et le texte or (`hpXHz`) ;
// ouvert, il garde le texte crème.
const TRIGGER_ACTIVE =
  "border-lux-gold/16 bg-lux-gold/16 text-lux-gold hover:bg-lux-gold/20 data-popup-open:text-lux-cream dark:border-lux-gold/16 dark:bg-lux-gold/16 dark:hover:bg-lux-gold/20"

const NO_FILTERS: TransactionFilters = {
  categoryId: null,
  transactionTypeIds: [],
  zoneIds: [],
  statuses: [],
}

const STATUS_ITEMS = TRANSACTION_STATUSES.map((status) => ({
  value: status,
  label: TRANSACTION.status[status],
}))

// Combien de filtres s'appliquent : un par liste qui n'est pas sur « tous… » (trois secteurs cochés comptent pour un
// seul filtre). La recherche ne compte pas (son champ est déjà sous les yeux).
const countActive = ({
  categoryId,
  transactionTypeIds,
  zoneIds,
  statuses,
}: TransactionFilters) =>
  (categoryId !== null ? 1 : 0) +
  [transactionTypeIds, zoneIds, statuses].filter((list) => list.length > 0)
    .length

// Le contenu du panneau : les listes éditent un brouillon, que « Appliquer » envoie et que
// « Réinitialiser » vide (sans l'envoyer). Il naît à l'ouverture du panneau : le brouillon repart toujours
// des filtres de l'URL. La liste des secteurs demande `zone:read` : sans ce droit, ou si elle ne charge pas, elle
// n'est pas proposée (les autres filtres le sont toujours).
function TransactionsFiltersForm({
  initial,
  categoryOptions,
  typeOptions,
  optionsDisabled,
  onApply,
  onClose,
}: {
  initial: TransactionFilters
  categoryOptions: SelectFieldOption[]
  typeOptions: SelectFieldOption[]
  optionsDisabled: boolean
  onApply: (filters: TransactionFilters) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(initial)
  const zones = useZoneOptions()
  const showZone = !zones.isForbidden && !zones.isError
  const zoneItems = useMemo(
    () => [
      { value: TRANSACTION_TYPE_NO_ZONE, label: TRANSACTION.filter.zone.none },
      ...zones.options,
    ],
    [zones.options]
  )
  const set = <K extends keyof TransactionFilters>(
    key: K,
    value: TransactionFilters[K]
  ) => setDraft((previous) => ({ ...previous, [key]: value }))

  return (
    <>
      {/* La croix et « Réinitialiser » dessinent la maquette, mais leur zone cliquable dépasse le dessin
          (marges négatives) : au moins 24 × 24 px, la cible minimale de WCAG 2.2 AA. */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <PopoverTitle className="text-sm font-semibold text-lux-cream">
          {TRANSACTION.filter.title}
        </PopoverTitle>
        <button
          type="button"
          aria-label={TRANSACTION.filter.close}
          onClick={onClose}
          className="-my-1.5 -mr-2 grid size-8 place-items-center rounded-md text-lux-muted outline-none hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          <XIcon aria-hidden="true" className="size-[15px]" />
        </button>
      </div>

      <div className="flex flex-col gap-3.5 border-y border-lux-cream/12 p-4">
        <FilterSelect
          label={TRANSACTION.filter.category.label}
          allLabel={TRANSACTION.filter.category.all}
          items={categoryOptions}
          value={draft.categoryId}
          onValueChange={(next) => set("categoryId", next)}
          disabled={optionsDisabled}
        />
        {showZone ? (
          <FilterMultiSelect
            label={TRANSACTION.filter.zone.label}
            allLabel={TRANSACTION.filter.zone.all}
            items={zoneItems}
            value={draft.zoneIds}
            onValueChange={(next) => set("zoneIds", next)}
            disabled={zones.isPending}
          />
        ) : null}
        <FilterMultiSelect
          label={TRANSACTION.filter.type.label}
          allLabel={TRANSACTION.filter.type.all}
          items={typeOptions}
          value={draft.transactionTypeIds}
          onValueChange={(next) => set("transactionTypeIds", next)}
          disabled={optionsDisabled}
        />
        <FilterMultiSelect
          label={TRANSACTION.filter.status.label}
          allLabel={TRANSACTION.filter.status.all}
          items={STATUS_ITEMS}
          value={draft.statuses}
          onValueChange={(next) =>
            set("statuses", next as TransactionFilters["statuses"])
          }
        />
      </div>

      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => setDraft(NO_FILTERS)}
          className="-mx-2 -my-1.5 rounded-md px-2 py-1.5 text-[12.5px] font-medium text-lux-muted outline-none hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          {TRANSACTION.filter.reset}
        </button>
        <Button
          type="button"
          onClick={() => onApply(draft)}
          className="h-auto rounded-lg px-3.5 py-2 text-[12.5px] font-semibold"
        >
          {TRANSACTION.filter.apply}
        </Button>
      </div>
    </>
  )
}

// Le bouton « Filtres » et son panneau (maquette `L5HWkI`, 320 px, calqué sur celui des biens) : catégorie du
// bien (un seul choix), puis secteur (de la marge), type de transaction et statut, **à choix multiple**. Les choix de « Catégorie » et de « Type » viennent de l'API
// (`useTransactionOptions`), jamais d'une liste écrite ici. « Appliquer » envoie les filtres (retour en page 1)
// et ferme le panneau.
export function TransactionsFilters({
  value,
  categoryOptions,
  typeOptions,
  optionsPending,
  onApply,
}: {
  // Les filtres en cours, ceux de l'URL.
  value: TransactionFilters
  categoryOptions: SelectFieldOption[]
  typeOptions: SelectFieldOption[]
  // Les listes de catégories et de types chargent encore.
  optionsPending: boolean
  onApply: (filters: TransactionFilters) => void
}) {
  const [open, setOpen] = useState(false)
  const activeCount = countActive(value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(TRIGGER, activeCount > 0 && TRIGGER_ACTIVE)}
          />
        }
      >
        <SlidersHorizontalIcon aria-hidden="true" className="size-[15px]" />
        {TRANSACTION.filter.button}
        {activeCount > 0 ? (
          <>
            {/* La pastille (18 px, maquette `r6Cie3`) est visuelle ; le nombre est annoncé à part. */}
            <span
              aria-hidden="true"
              className="grid size-[18px] place-items-center rounded-full bg-lux-gold text-[11px] font-bold text-lux-ink"
            >
              {activeCount}
            </span>
            <span className="sr-only">
              {TRANSACTION.filter.active(activeCount)}
            </span>
          </>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="theme-lux w-80 gap-0 rounded-xl p-0 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-lux-cream/12"
      >
        <TransactionsFiltersForm
          initial={value}
          categoryOptions={categoryOptions}
          typeOptions={typeOptions}
          optionsDisabled={optionsPending}
          onApply={(filters) => {
            onApply(filters)
            setOpen(false)
          }}
          onClose={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  )
}
