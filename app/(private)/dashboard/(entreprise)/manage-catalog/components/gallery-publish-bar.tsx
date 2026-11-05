"use client"

import { cn } from "cn"
import { RotateCcwIcon, SendIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"
import { GALLERY } from "@/constants/gallery"

import type { GalleryChange } from "../types/gallery"

// La barre de publication (maquette `Y69r3`, « Publish Bar ») : « 2 modifications non publiées » et, à côté, ce qui a
// changé (« Ordre des catégories · Biens de « Villas & Domaines » »), « Annuler les modifications » et « Publier la
// galerie ». Tant que rien ne change, elle le dit et ses deux boutons sont éteints. Collée au bas de la page : on
// la garde sous la main en faisant défiler les 10 cases.
export function GalleryPublishBar({
  changes,
  isPending,
  onDiscard,
  onPublish,
}: {
  changes: GalleryChange[]
  isPending: boolean
  onDiscard: () => void
  onPublish: () => void
}) {
  const text = GALLERY.publish
  const isDirty = changes.length > 0

  return (
    <div
      role="region"
      aria-label={text.submit}
      className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-lux-gold/30 bg-lux-surface-1 py-3 pr-3.5 pl-[18px] shadow-lg"
    >
      <p
        aria-live="polite"
        className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1"
      >
        <span
          aria-hidden="true"
          className={cn(
            "size-2 shrink-0 rounded-full",
            isDirty ? "bg-lux-gold" : "bg-lux-text-dim"
          )}
        />
        <span className="text-[12.5px] font-semibold text-lux-cream">
          {isDirty ? text.dirty(changes.length) : text.clean}
        </span>
        <span className="min-w-0 text-[11.5px] text-lux-muted">
          {isDirty
            ? changes.map(({ label }) => label).join(" · ")
            : text.cleanDetail}
        </span>
      </p>

      <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:flex-nowrap">
        <Button
          type="button"
          variant="outline"
          disabled={!isDirty || isPending}
          onClick={onDiscard}
          className="h-[38px] flex-1 gap-2 rounded-[10px] px-3.5 text-[12.5px] font-semibold sm:flex-none"
        >
          <RotateCcwIcon aria-hidden="true" className="size-3.5" />
          {text.discard}
        </Button>
        <Button
          type="button"
          disabled={!isDirty || isPending}
          onClick={onPublish}
          className="h-[38px] flex-1 gap-2 rounded-[10px] px-4 text-[12.5px] font-bold sm:flex-none"
        >
          {isPending ? (
            <LoaderSpinner />
          ) : (
            <SendIcon aria-hidden="true" className="size-3.5" />
          )}
          {isPending ? text.pending : text.submit}
        </Button>
      </div>
    </div>
  )
}
