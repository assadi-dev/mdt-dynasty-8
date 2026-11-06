"use client"

import { cn } from "cn"
import { CheckIcon } from "lucide-react"

import { PropertyCover } from "@/components/shared/Properties/property-cover"
import { FEATURED_PROPERTY } from "@/constants/featured-property"
import type { FeaturedPropertyOption } from "@/features/featured-properties/dto/schema"

const text = FEATURED_PROPERTY.picker

const TAG =
  "absolute top-[7px] flex h-[22px] items-center gap-1 rounded-full px-2 text-[10.5px] font-semibold"

// Une carte de la liste de choix (maquette `St06k`, l'image et le nom seulement). Trois états : choisie (contour or, son
// rang et une coche), libre, et **sans photo** : grisée et non sélectionnable, car le site ne la montrerait pas. Une carte
// libre s'éteint aussi quand les cinq places sont prises.
export function FeaturedPropertyChoice({
  property,
  rank,
  isFull,
  onToggle,
}: {
  property: FeaturedPropertyOption
  // Sa position dans le brouillon, si elle est choisie.
  rank: number | null
  isFull: boolean
  onToggle: () => void
}) {
  const isSelected = rank !== null
  const hasPhoto = property.coverUrl !== null
  // Un bien déjà choisi reste décochable, même s'il a perdu sa photo depuis.
  const disabled = !isSelected && (!hasPhoto || isFull)

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isSelected}
      aria-label={text.cardLabel(property.name)}
      title={hasPhoto ? undefined : text.withoutPhotoHint}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "flex h-[132px] w-full flex-col overflow-hidden rounded-[10px] border bg-lux-ink text-left transition-colors outline-none focus-visible:shadow-lux-focus disabled:cursor-not-allowed",
        isSelected ? "border-lux-gold" : "border-lux-cream/12",
        disabled && "opacity-50"
      )}
    >
      <span className="relative block h-[92px] shrink-0">
        <PropertyCover
          url={property.coverUrl}
          className={cn(
            "h-full w-full rounded-none border-0",
            !hasPhoto && "grayscale"
          )}
        />
        {isSelected ? (
          <>
            <span
              className={cn(
                TAG,
                "left-[7px] w-[22px] justify-center bg-lux-gold px-0 text-lux-ink"
              )}
            >
              {rank}
            </span>
            <span
              className={cn(
                TAG,
                "right-[7px] w-[22px] justify-center bg-lux-gold px-0 text-lux-ink"
              )}
            >
              <CheckIcon aria-hidden="true" className="size-3" />
            </span>
          </>
        ) : !hasPhoto ? (
          <span className={cn(TAG, "left-[7px] bg-lux-ink/80 text-lux-cream")}>
            {text.withoutPhoto}
          </span>
        ) : null}
      </span>
      <span
        className={cn(
          "flex min-w-0 flex-1 items-center px-2.5",
          isSelected && "bg-lux-gold/12"
        )}
      >
        <span
          className={cn(
            "truncate font-lux text-sm leading-none font-medium",
            isSelected ? "text-lux-gold-soft" : "text-lux-cream"
          )}
        >
          {property.name}
        </span>
      </span>
    </button>
  )
}
