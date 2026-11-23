"use client"

import { cn } from "cn"
import { CheckIcon } from "lucide-react"

import { PropertyCover } from "@/components/shared/Properties/property-cover"
import { FEATURED_PROPERTY } from "@/constants/featured-property"
import type { FeaturedPropertyOption } from "@/features/featured-properties/dto/schema"

const text = FEATURED_PROPERTY.picker

const TAG =
  "absolute top-[7px] flex h-[22px] items-center gap-1 rounded-full px-2 text-[10.5px] font-semibold"

// Une carte de la liste de choix (maquette `St06k`, l'image et le nom seulement). **Son format est celui de la maquette** :
// presque carrée (139 × 138 px), la photo sur 72 % de la hauteur et le nom sur le reste. Le format est fixé par `aspect-square`
// et ces proportions, jamais par une hauteur en pixels : la carte suit sa largeur. Trois états : choisie (contour or, son
// rang et une coche), libre (un rond vide en haut à droite), et **sans photo** : grisée et non sélectionnable, car le site ne
// la montrerait pas. Une carte libre s'éteint aussi quand les cinq places sont prises.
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
        "flex aspect-square w-full flex-col overflow-hidden rounded-[10px] border bg-background text-left transition-colors outline-none focus-visible:shadow-lux-focus disabled:cursor-not-allowed",
        isSelected ? "border-primary-edge" : "border-foreground/12",
        disabled && "opacity-50"
      )}
    >
      <span className="dark relative block min-h-0 flex-[72]">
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
                "left-[7px] w-[22px] justify-center bg-primary px-0 text-primary-foreground"
              )}
            >
              {rank}
            </span>
            <span
              className={cn(
                TAG,
                "right-[7px] w-[22px] justify-center bg-primary px-0 text-primary-foreground"
              )}
            >
              <CheckIcon aria-hidden="true" className="size-3" />
            </span>
          </>
        ) : !hasPhoto ? (
          <span className={cn(TAG, "left-[7px] bg-background/80 text-foreground")}>
            {text.withoutPhoto}
          </span>
        ) : !disabled ? (
          // Le rond vide d'une carte libre : on voit qu'elle se coche.
          <span
            aria-hidden="true"
            className="absolute top-[7px] right-[7px] size-[22px] rounded-full border border-foreground/70 bg-background/60"
          />
        ) : null}
      </span>
      <span
        className={cn(
          "flex min-w-0 flex-[28] items-center px-2.5",
          isSelected && "bg-tint/12"
        )}
      >
        <span
          className={cn(
            "truncate font-lux text-sm leading-none font-medium",
            isSelected ? "text-gold-soft" : "text-foreground"
          )}
        >
          {property.name}
        </span>
      </span>
    </button>
  )
}
