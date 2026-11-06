"use client"

import { cn } from "cn"
import { ExternalLinkIcon, MoveIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { useId, useState } from "react"

import { useSwapySort } from "@/components/shared/PhotoUploader/hooks/use-swapy-sort"
import { slotId } from "@/components/shared/PhotoUploader/photo-rules"
import {
  SCROLL_AREA,
  SegmentBar,
} from "@/components/shared/SegmentBar/segment-bar"
import { Button } from "@/components/ui/button"
import { CATALOG } from "@/constants/catalog"
import { GALLERY } from "@/constants/gallery"
import { APP_PAGES } from "@/core/page-and-routes"
import { GALLERY_PROPERTIES_MAX } from "@/features/gallery/dto/schema"

import type { GalleryDraftCategory } from "../types/gallery"
import { GalleryPropertySlot } from "./gallery-property-slot"

// Les cases se rangent en grille selon la largeur : deux colonnes sur mobile, puis des colonnes de 175 px au moins, **cinq
// au plus** (les deux rangées de cinq de la maquette) : sur un écran large les cartes s'élargissent au lieu de se multiplier.
// **Leur hauteur suit leur largeur** (`CELL`) : elles ne s'étirent pas pour remplir l'écran, elles ne s'écrasent jamais. Quand
// les rangées dépassent la hauteur de l'écran, la page défile (la barre de publication reste collée en bas).
const SLOT_GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(max(175px,calc((100%_-_48px)/5)),1fr))]"
// Le format d'une case, commun aux biens, à la case libre et aux cases vides : carrée sur mobile, un peu plus large que
// haute dès `sm` (une photo de bien est un paysage).
const CELL = "aspect-square sm:aspect-[5/4]"

// L'étape 2 de la page (maquette `Y69r3`) : la catégorie choisie à gauche, ses 10 cases de biens. L'en-tête dit son
// rang (« Catégorie 01 »), son nom et si le site la montre, avec « Voir sur le site » (l'accueil, section Galerie, dans
// un autre onglet : le brouillon ne se perd pas) et, pour qui peut modifier, « Retirer de la galerie ». Dessous, « Biens
// affichés 6 / 10 » et « Ajouter des biens » ; les cases sont les biens dans l'ordre (glissez par la pastille, ou ‹ ›),
// puis la prochaine case libre, qui ouvre la même fenêtre, puis les numéros des cases vides.
export function GalleryCategoryEditor({
  category,
  rank,
  canEdit,
  onAddProperties,
  onRemoveProperty,
  onMoveProperty,
  onReorderProperties,
  onRemoveCategory,
}: {
  category: GalleryDraftCategory
  rank: number
  canEdit: boolean
  onAddProperties: () => void
  onRemoveProperty: (propertyId: string) => void
  onMoveProperty: (propertyId: string, offset: number) => void
  onReorderProperties: (ids: string[]) => void
  onRemoveCategory: () => void
}) {
  const text = GALLERY.editor
  const titleId = useId()
  const count = category.properties.length
  const isFull = count >= GALLERY_PROPERTIES_MAX
  // Dit la nouvelle position après un déplacement au clavier ou au clic (les flèches ne rendent rien d'autre).
  const [announcement, setAnnouncement] = useState("")

  const { containerRef } = useSwapySort({
    ids: category.properties.map(({ id }) => id),
    onReorder: onReorderProperties,
    enabled: canEdit && count > 1,
  })

  return (
    <section
      aria-labelledby={titleId}
      className="flex min-w-0 flex-col gap-[18px] rounded-xl border border-lux-cream/12 bg-lux-surface-1 p-5 lg:min-h-0"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-lux-cream/6 px-2 py-[3px] text-[10.5px] font-semibold text-lux-muted">
              {text.step}
            </span>
            <span className="text-[11.5px] font-semibold text-lux-gold">
              {text.context(rank)}
            </span>
          </div>
          <h2
            id={titleId}
            className="truncate text-[19px] font-bold text-lux-cream"
          >
            {category.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11.5px] font-semibold",
              category.isVisible
                ? "bg-[#6fbf73]/12 text-[#8fd493]"
                : "bg-lux-cream/6 text-lux-muted"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                category.isVisible ? "bg-[#6fbf73]" : "bg-lux-text-dim"
              )}
            />
            {category.isVisible ? text.visible : text.hidden}
          </span>
          <a
            href={`${APP_PAGES.catalog.path}#${CATALOG.gallery.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-lux-cream/12 px-2.5 py-1.5 text-[11.5px] font-semibold text-lux-cream transition-colors outline-none hover:bg-lux-cream/8 focus-visible:shadow-lux-focus"
          >
            {text.viewOnSite}
            <ExternalLinkIcon
              aria-hidden="true"
              className="size-3 text-lux-gold"
            />
          </a>
          {canEdit ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={text.removeCategory}
              title={text.removeCategory}
              onClick={onRemoveCategory}
              className="text-lux-muted hover:bg-lux-alert/12 hover:text-lux-alert-soft dark:hover:bg-lux-alert/12"
            >
              <Trash2Icon aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2.5">
              <h3 className="text-[13px] font-bold text-lux-cream">
                {text.properties}
              </h3>
              <SegmentBar
                total={GALLERY_PROPERTIES_MAX}
                filled={count}
                label={text.progress(count)}
                className="w-[127px]"
              />
              <span className="text-[12.5px] font-bold text-lux-gold">
                {text.counter(count)}
              </span>
            </div>
            {canEdit ? (
              <p className="flex items-center gap-[5px] text-[11.5px] text-lux-muted">
                <MoveIcon aria-hidden="true" className="size-[13px]" />
                {text.hint}
              </p>
            ) : null}
          </div>
          {canEdit ? (
            <Button
              type="button"
              disabled={isFull}
              onClick={onAddProperties}
              className="h-[34px] gap-[7px] rounded-[9px] px-3.5 text-[12.5px] font-bold"
            >
              <PlusIcon aria-hidden="true" className="size-3.5" />
              {text.addProperties}
            </Button>
          ) : null}
        </div>

        <div className={cn("flex-1", SCROLL_AREA)}>
          <div
            ref={containerRef}
            role="group"
            aria-label={text.slotsLabel(category.name)}
            className={SLOT_GRID}
          >
            {category.properties.map((property, index) => (
              <div
                key={slotId(index)}
                data-swapy-slot={slotId(index)}
                className={cn(
                  CELL,
                  "rounded-[9px] data-[swapy-highlighted]:ring-2 data-[swapy-highlighted]:ring-lux-gold/60"
                )}
              >
                <GalleryPropertySlot
                  key={property.id}
                  property={property}
                  rank={index + 1}
                  isFirst={index === 0}
                  isLast={index === count - 1}
                  canEdit={canEdit}
                  onRemove={() => onRemoveProperty(property.id)}
                  onMove={(offset) => {
                    onMoveProperty(property.id, offset)
                    setAnnouncement(
                      text.moved(property.name, index + 1 + offset)
                    )
                  }}
                />
              </div>
            ))}

            {Array.from(
              { length: GALLERY_PROPERTIES_MAX - count },
              (_, index) =>
                index === 0 && canEdit ? (
                  <button
                    key={`free-${count + index}`}
                    type="button"
                    onClick={onAddProperties}
                    className={cn(
                      CELL,
                      "flex flex-col items-center justify-center gap-1.5 rounded-[9px] border border-dashed border-lux-gold/50 bg-lux-gold/6 transition-colors outline-none hover:bg-lux-gold/12 focus-visible:shadow-lux-focus"
                    )}
                  >
                    <span className="grid size-7 place-items-center rounded-full bg-lux-gold/24 text-lux-gold">
                      <PlusIcon aria-hidden="true" className="size-3.5" />
                    </span>
                    <span className="text-xs font-semibold text-lux-gold-soft">
                      {text.addProperty}
                    </span>
                    <span className="text-[10.5px] text-lux-muted">
                      {text.position(count + index + 1)}
                    </span>
                  </button>
                ) : (
                  <div
                    key={`free-${count + index}`}
                    aria-hidden="true"
                    className={cn(
                      CELL,
                      "grid place-items-center rounded-[9px] border border-lux-cream/8 bg-lux-cream/[0.02] text-[13px] font-semibold text-lux-cream/20"
                    )}
                  >
                    {count + index + 1}
                  </div>
                )
            )}
          </div>
        </div>
        <p aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement}
        </p>
      </div>
    </section>
  )
}
