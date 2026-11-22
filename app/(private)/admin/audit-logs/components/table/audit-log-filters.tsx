"use client"

import { SlidersHorizontalIcon, XIcon } from "lucide-react"
import { useMemo, useState } from "react"

import { AUDIT_CATEGORY_META } from "@/components/shared/AuditLog/audit-log-meta"
import { FilterMultiSelect } from "@/components/shared/Inputs/filter-multi-select"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { AUDIT_LOG } from "@/constants/audit-log"
import { AuditCategorySchema } from "@/features/audit/dto/schema"
import { toFullName } from "@/lib/full-name"
import { cn } from "@/lib/utils"

import { useFetchTeamMemberCollection } from "@/app/(private)/dashboard/(entreprise)/trombinoscope/hooks/use-fetch-team-member-collection"

// Les filtres du journal que le panneau édite : les auteurs (des fiches d'employés) et les catégories. Aucun coché = tous.
export type AuditLogFilterValue = {
  authorIds: string[]
  categories: string[]
}

const NO_FILTERS: AuditLogFilterValue = { authorIds: [], categories: [] }

// Les auteurs possibles : l'équipe, du plus haut rang au plus bas, en une page (l'agence tient dans la taille maximale d'une page).
const TEAM_QUERY = { pageSize: 100, orderBy: "rank" } as const

// Le bouton « Filtres » de la barre d'outils : même gabarit que « Colonnes » et que le « Filtres » de Locations - Ventes ; ouvert, fond
// et contour or ; des filtres actifs (panneau fermé) : fond or léger et texte or.
const TRIGGER =
  "h-[38px] gap-2 max-sm:w-full rounded-[10px] border-lux-cream/12 bg-lux-surface-1 px-3.5 text-[13px] font-medium text-lux-cream hover:bg-lux-cream/8 data-popup-open:border-lux-gold data-popup-open:bg-lux-gold/16 dark:border-lux-cream/12 dark:bg-lux-surface-1 dark:hover:bg-lux-cream/8 dark:data-popup-open:border-lux-gold dark:data-popup-open:bg-lux-gold/16"
const TRIGGER_ACTIVE =
  "border-lux-gold/16 bg-lux-gold/16 text-lux-gold hover:bg-lux-gold/20 data-popup-open:text-lux-cream dark:border-lux-gold/16 dark:bg-lux-gold/16 dark:hover:bg-lux-gold/20"

// Combien de filtres s'appliquent : un par liste qui n'est pas sur « tous… » (trois auteurs cochés comptent pour un seul filtre). La
// recherche et la période ne comptent pas : leurs contrôles sont déjà sous les yeux.
const countActive = ({ authorIds, categories }: AuditLogFilterValue) =>
  [authorIds, categories].filter((list) => list.length > 0).length

// Le contenu du panneau : les deux listes éditent un brouillon, que « Appliquer » envoie et que « Réinitialiser » vide (sans l'envoyer).
// Il naît à l'ouverture du panneau : le brouillon repart toujours des filtres de l'URL. Les auteurs viennent du trombinoscope
// (`GET /employees/team`, ouvert à toute session : aucune donnée RH) ; la liste est grisée tant qu'ils chargent.
function AuditLogFiltersForm({
  initial,
  canViewPrivate,
  onApply,
  onClose,
}: {
  initial: AuditLogFilterValue
  canViewPrivate: boolean
  onApply: (filters: AuditLogFilterValue) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(initial)
  const { data: team } = useFetchTeamMemberCollection(TEAM_QUERY)

  const authorItems = useMemo(
    () =>
      (team?.items ?? []).map((member) => ({
        value: member.id,
        label: toFullName(member),
      })),
    [team]
  )
  // Les catégories, dans l'ordre du catalogue. « Privé » (les favoris personnels) n'est proposée qu'au rôle système : l'API n'envoie jamais
  // ces lignes aux autres.
  const categoryItems = useMemo(
    () =>
      AuditCategorySchema.options
        .filter((category) => canViewPrivate || category !== "private")
        .map((category) => ({
          value: category,
          label: AUDIT_CATEGORY_META[category]?.label ?? category,
        })),
    [canViewPrivate]
  )

  return (
    <>
      {/* La croix et « Réinitialiser » dessinent la maquette, mais leur zone cliquable dépasse le dessin (marges négatives) : au
          moins 24 × 24 px, la cible minimale de WCAG 2.2 AA. */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <PopoverTitle className="text-sm font-semibold text-lux-cream">
          {AUDIT_LOG.filter.title}
        </PopoverTitle>
        <button
          type="button"
          aria-label={AUDIT_LOG.filter.close}
          onClick={onClose}
          className="-my-1.5 -mr-2 grid size-8 place-items-center rounded-md text-lux-muted outline-none hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          <XIcon aria-hidden="true" className="size-[15px]" />
        </button>
      </div>

      <div className="flex flex-col gap-3.5 border-y border-lux-cream/12 p-4">
        <FilterMultiSelect
          label={AUDIT_LOG.filter.author.label}
          allLabel={AUDIT_LOG.filter.author.all}
          items={authorItems}
          value={draft.authorIds}
          onValueChange={(authorIds) =>
            setDraft((previous) => ({ ...previous, authorIds }))
          }
          disabled={!team}
        />
        <FilterMultiSelect
          label={AUDIT_LOG.filter.category.label}
          allLabel={AUDIT_LOG.filter.category.all}
          items={categoryItems}
          value={draft.categories}
          onValueChange={(categories) =>
            setDraft((previous) => ({ ...previous, categories }))
          }
        />
      </div>

      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={() => setDraft(NO_FILTERS)}
          className="-mx-2 -my-1.5 rounded-md px-2 py-1.5 text-[12.5px] font-medium text-lux-muted outline-none hover:text-lux-cream focus-visible:shadow-lux-focus"
        >
          {AUDIT_LOG.filter.clear}
        </button>
        <Button
          type="button"
          onClick={() => onApply(draft)}
          className="h-auto rounded-lg px-3.5 py-2 text-[12.5px] font-semibold"
        >
          {AUDIT_LOG.filter.apply}
        </Button>
      </div>
    </>
  )
}

// Le bouton « Filtres » et son panneau (320 px, calqué sur celui de Locations - Ventes) : l'auteur et la catégorie, **à choix multiple**.
// « Appliquer » envoie les filtres (retour en page 1) et ferme le panneau. Le bouton dit combien de filtres sont actifs.
export function AuditLogFilters({
  value,
  onApply,
  canViewPrivate,
}: {
  // Les filtres en cours, ceux de l'URL.
  value: AuditLogFilterValue
  onApply: (filters: AuditLogFilterValue) => void
  // La catégorie « Privé » est proposée au rôle système seulement.
  canViewPrivate: boolean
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
        {AUDIT_LOG.filter.button}
        {activeCount > 0 ? (
          <>
            {/* La pastille (18 px) est visuelle ; le nombre est annoncé à part. */}
            <span
              aria-hidden="true"
              className="grid size-[18px] place-items-center rounded-full bg-lux-gold text-[11px] font-bold text-lux-ink"
            >
              {activeCount}
            </span>
            <span className="sr-only">
              {AUDIT_LOG.filter.active(activeCount)}
            </span>
          </>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="theme-lux w-80 gap-0 rounded-xl p-0 shadow-[0_16px_40px_rgba(0,0,0,0.6)] ring-lux-cream/12"
      >
        <AuditLogFiltersForm
          initial={value}
          canViewPrivate={canViewPrivate}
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
