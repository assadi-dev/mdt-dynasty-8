"use client"

import { cn } from "cn"
import { LightbulbIcon, PlusIcon } from "lucide-react"
import { useId } from "react"

import { slotId } from "@/components/shared/PhotoUploader/photo-rules"
import { useSwapySort } from "@/components/shared/PhotoUploader/hooks/use-swapy-sort"
import {
  SCROLL_AREA,
  SegmentBar,
} from "@/components/shared/SegmentBar/segment-bar"
import { GALLERY } from "@/constants/gallery"
import { GALLERY_CATEGORIES_MAX } from "@/features/gallery/dto/schema"

import type { GalleryDraft } from "../types/gallery"
import { GalleryCategoryRow } from "./gallery-category-row"

// L'étape 1 de la page (maquette `Y69r3`) : les catégories de la galerie dans l'ordre de l'accueil, 10 au plus, sur
// 3 / 10 segments. Chaque ligne se monte, se descend, se glisse par sa poignée et se masque ; « Ajouter une catégorie »
// s'éteint à la limite. Sans droit de modification, la liste n'a que ses lignes.
export function GalleryCategoriesPanel({
  categories,
  selectedId,
  canEdit,
  onSelect,
  onMove,
  onReorder,
  onToggleVisibility,
  onAdd,
}: {
  categories: GalleryDraft
  selectedId: string | null
  canEdit: boolean
  onSelect: (id: string) => void
  onMove: (id: string, offset: number) => void
  onReorder: (ids: string[]) => void
  onToggleVisibility: (id: string) => void
  onAdd: () => void
}) {
  const text = GALLERY.categories
  const titleId = useId()
  const remaining = GALLERY_CATEGORIES_MAX - categories.length

  const { containerRef } = useSwapySort({
    ids: categories.map(({ id }) => id),
    onReorder,
    enabled: canEdit && categories.length > 1,
  })

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3.5 rounded-xl border border-lux-cream/12 bg-lux-surface-1 p-[18px] lg:min-h-0"
    >
      <header className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="text-sm font-bold text-lux-cream">
            {text.title}
          </h2>
          <span className="rounded-full bg-lux-cream/6 px-2 py-[3px] text-[10.5px] font-semibold text-lux-muted">
            {text.step}
          </span>
        </div>
        <p className="text-[11.5px] text-lux-muted">{text.hint}</p>
      </header>

      <div className="flex items-center gap-2.5">
        <SegmentBar
          total={GALLERY_CATEGORIES_MAX}
          filled={categories.length}
          label={text.progress(categories.length)}
          className="flex-1 gap-1"
        />
        <span className="text-xs font-bold text-lux-gold">
          {text.counter(categories.length)}
        </span>
      </div>

      {categories.length === 0 ? (
        <p className="rounded-[10px] border border-dashed border-lux-cream/20 px-3 py-6 text-center text-xs text-lux-muted">
          {text.empty}
        </p>
      ) : (
        <ul
          ref={containerRef as React.Ref<HTMLUListElement>}
          aria-label={text.listLabel}
          className={cn("flex flex-col gap-2", SCROLL_AREA)}
        >
          {categories.map((category, index) => (
            <li
              key={slotId(index)}
              data-swapy-slot={slotId(index)}
              className="rounded-[10px] data-[swapy-highlighted]:ring-2 data-[swapy-highlighted]:ring-lux-gold/60"
            >
              <GalleryCategoryRow
                key={category.id}
                category={category}
                rank={index + 1}
                isFirst={index === 0}
                isLast={index === categories.length - 1}
                isSelected={category.id === selectedId}
                canEdit={canEdit}
                onSelect={() => onSelect(category.id)}
                onMove={(offset) => onMove(category.id, offset)}
                onToggleVisibility={() => onToggleVisibility(category.id)}
              />
            </li>
          ))}
        </ul>
      )}

      {canEdit ? (
        <button
          type="button"
          disabled={remaining <= 0}
          onClick={onAdd}
          className="flex h-10 items-center justify-center gap-2 rounded-[10px] border border-lux-gold/40 text-[12.5px] font-semibold text-lux-gold transition-colors outline-none hover:bg-lux-gold/8 focus-visible:shadow-lux-focus disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
        >
          <PlusIcon aria-hidden="true" className="size-3.5" />
          {text.add}
          <span className="rounded-full bg-lux-gold/24 px-[7px] py-0.5 text-[10.5px] font-semibold">
            {remaining > 0 ? text.remaining(remaining) : text.full}
          </span>
        </button>
      ) : null}

      <p className="mt-auto flex gap-2.5 rounded-[10px] bg-lux-cream/6 p-3 text-[11.5px] leading-[1.45] text-lux-muted">
        <LightbulbIcon
          aria-hidden="true"
          className="mt-px size-3.5 shrink-0 text-lux-gold"
        />
        {text.tip}
      </p>
    </section>
  )
}
