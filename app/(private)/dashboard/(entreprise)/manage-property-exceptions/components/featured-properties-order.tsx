"use client"

import { cn } from "cn"
import { useState } from "react"

import { useSwapySort } from "@/components/shared/PhotoUploader/hooks/use-swapy-sort"
import { slotId } from "@/components/shared/PhotoUploader/photo-rules"
import { FEATURED_PROPERTY } from "@/constants/featured-property"

import { shownOnSite } from "../services/featured-properties.utils"
import type {
  FeaturedDraft,
  FeaturedDraftAction,
} from "../types/featured-properties"
import { FeaturedPropertyRow } from "./featured-property-row"

const text = FEATURED_PROPERTY.order

// « Ordre d'affichage » (maquette `St06k`) : **c'est ici que se fait le glisser-déposer**. Dans cette liste verticale, le
// mode `hover` de `useSwapySort` décale les biens un à un : glisser le 5ᵉ sur le 1ᵉʳ donne 5, 1, 2, 3, 4. Les flèches sont le
// chemin au clavier, et disent la nouvelle position.
export function FeaturedPropertiesOrder({
  draft,
  canEdit,
  dispatch,
}: {
  draft: FeaturedDraft
  canEdit: boolean
  dispatch: (action: FeaturedDraftAction) => void
}) {
  const [announcement, setAnnouncement] = useState("")
  const shown = shownOnSite(draft)

  const { containerRef } = useSwapySort({
    ids: draft.map(({ id }) => id),
    onReorder: (ids) => dispatch({ type: "reorder", ids }),
    enabled: canEdit && draft.length > 1,
  })

  function move(id: string, name: string, index: number, offset: number) {
    dispatch({ type: "move", id, offset })
    setAnnouncement(text.moved(name, index + offset + 1))
  }

  return (
    <div className="flex flex-col gap-2.5">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-sm font-bold text-foreground">{text.title}</h2>
        <p className="text-[11.5px] text-muted-foreground">{text.hint}</p>
      </header>

      {draft.length === 0 ? (
        <p className="rounded-[10px] border border-dashed border-foreground/20 px-3 py-6 text-center text-xs text-muted-foreground">
          {text.empty}
        </p>
      ) : null}

      {/* Toujours dans la page, même vide : `useSwapySort` crée Swapy une seule fois, au montage, sur cet élément. Absent
          à ce moment-là (aucun bien placé), plus aucun glissement ne marcherait une fois des biens choisis. */}
      <ul
        ref={containerRef as React.Ref<HTMLUListElement>}
        aria-label={text.listLabel}
        className={cn("flex flex-col gap-2", draft.length === 0 && "hidden")}
      >
        {draft.map((property, index) => {
          const position = shown.findIndex(({ id }) => id === property.id)
          return (
            <li
              key={slotId(index)}
              data-swapy-slot={slotId(index)}
              className="rounded-[10px] data-[swapy-highlighted]:ring-2 data-[swapy-highlighted]:ring-ring/60"
            >
              <FeaturedPropertyRow
                key={property.id}
                property={property}
                rank={index + 1}
                sitePosition={position < 0 ? null : position + 1}
                canEdit={canEdit}
                isFirst={index === 0}
                isLast={index === draft.length - 1}
                onMove={(offset) =>
                  move(property.id, property.name, index, offset)
                }
                onRemove={() => dispatch({ type: "remove", id: property.id })}
              />
            </li>
          )
        })}
      </ul>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}
