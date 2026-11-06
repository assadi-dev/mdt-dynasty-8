import { cn } from "cn"

import { PropertyCover } from "@/components/shared/Properties/property-cover"
import { FEATURED_PROPERTY } from "@/constants/featured-property"

import { shownOnSite } from "../services/featured-properties.utils"
import type {
  FeaturedDraft,
  FeaturedDraftProperty,
} from "../types/featured-properties"

const text = FEATURED_PROPERTY.preview

// Une case de la mosaïque : la photo et le nom, ou le numéro d'une place libre.
function PreviewTile({
  property,
  rank,
  className,
}: {
  property: FeaturedDraftProperty | undefined
  rank: number
  className?: string
}) {
  if (!property) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "grid place-items-center rounded-lg border border-dashed border-lux-cream/20 font-lux text-sm text-lux-muted",
          className
        )}
      >
        {rank}
      </div>
    )
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border border-lux-cream/12",
        className
      )}
    >
      <PropertyCover
        url={property.coverUrl}
        className="size-full rounded-none border-0"
      />
      <span className="absolute inset-x-0 bottom-0 truncate bg-lux-ink/70 px-2 py-1 font-lux text-xs text-lux-cream">
        {property.name}
      </span>
    </div>
  )
}

// L'aperçu de la section (maquette `St06k`, copie réduite de la mosaïque `M7QSV4`), **en lecture seule** : le glissement se
// fait dans « Ordre d'affichage ». Il montre ce que le site montrera : un bien hors ligne ou sans photo laisse sa place
// au suivant. La place 1 est la grande carte, 2-3 la colonne de gauche, 4-5 celle de droite.
export function FeaturedPropertiesPreview({ draft }: { draft: FeaturedDraft }) {
  const shown = shownOnSite(draft)
  const tile = (rank: number, className: string) => (
    <PreviewTile property={shown[rank - 1]} rank={rank} className={className} />
  )

  return (
    <div className="flex flex-col gap-2.5">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-sm font-bold text-lux-cream">{text.title}</h2>
        <p className="text-[11.5px] text-lux-muted">{text.hint}</p>
      </header>

      <div
        role="img"
        aria-label={text.label(shown.map(({ name }) => name))}
        className="flex h-[176px] gap-2"
      >
        {tile(1, "w-1/2 shrink-0")}
        {[
          [2, 3],
          [4, 5],
        ].map(([first, second]) => (
          <div key={first} className="flex min-w-0 flex-1 flex-col gap-2">
            {tile(first, "min-h-0 flex-1")}
            {tile(second, "min-h-0 flex-1")}
          </div>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="text-[11.5px] text-lux-muted">{text.empty}</p>
      ) : null}
    </div>
  )
}
