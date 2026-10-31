"use client"

import {
  RotateCwIcon,
  Trash2Icon,
  Undo2Icon,
  ZoomInIcon,
  ZoomOutIcon,
  type LucideIcon,
} from "lucide-react"
import { Cropper, CropperPreview } from "react-advanced-cropper"
import "react-advanced-cropper/dist/style.css"

import { Button } from "@/components/ui/button"
import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import type {
  PhotoCropperController,
  PhotoSource,
} from "@/hooks/use-photo-cropper"

// Seules les poignées d'angle : le cadre garde son format (3:4), on le redimensionne en conservant ses
// proportions.
const CORNER_HANDLERS = {
  eastNorth: true,
  westNorth: true,
  eastSouth: true,
  westSouth: true,
  north: false,
  south: false,
  east: false,
  west: false,
}

function ToolButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="size-9 rounded-md text-lux-muted hover:bg-lux-cream/8 hover:text-lux-cream dark:hover:bg-lux-cream/8"
    >
      <Icon aria-hidden="true" />
    </Button>
  )
}

// Le recadrage d'une photo choisie : le canevas noir avec son cadre (tiers, poignées d'angle, le reste
// assombri), les outils (pivoter, zoom +/−, réinitialiser), la pastille du format, l'**aperçu** du portrait
// tel qu'il sera enregistré, puis le nom du fichier et « Retirer la photo ». Le recadrage lui-même
// (`getCanvas`) se demande au contrôleur : `controller.crop()`.
export function PhotoCropperEditor({
  controller,
  source,
  disabled = false,
}: {
  controller: PhotoCropperController
  source: PhotoSource
  disabled?: boolean
}) {
  const T = PHOTO_CROPPER
  const {
    cropperRef,
    previewRef,
    aspectRatio,
    updatePreview,
    rotate,
    zoomIn,
    zoomOut,
    reset,
    clear,
  } = controller

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div
          role="toolbar"
          aria-label={T.tools.label}
          aria-orientation="vertical"
          className="flex shrink-0 flex-row gap-1 sm:flex-col"
        >
          <ToolButton
            icon={RotateCwIcon}
            label={T.tools.rotate}
            onClick={rotate}
          />
          <ToolButton
            icon={ZoomInIcon}
            label={T.tools.zoomIn}
            onClick={zoomIn}
          />
          <ToolButton
            icon={ZoomOutIcon}
            label={T.tools.zoomOut}
            onClick={zoomOut}
          />
          <ToolButton icon={Undo2Icon} label={T.tools.reset} onClick={reset} />
        </div>

        <div
          role="group"
          aria-label={T.canvas.label}
          className="relative min-w-0 flex-1 overflow-hidden rounded-xl border border-lux-cream/12 bg-black"
        >
          <Cropper
            // Une autre photo repart d'un recadrage neuf.
            key={source.url}
            ref={cropperRef}
            src={source.url}
            onUpdate={updatePreview}
            onReady={updatePreview}
            stencilProps={{
              aspectRatio,
              grid: true,
              handlers: CORNER_HANDLERS,
              movable: !disabled,
              resizable: !disabled,
            }}
            className="h-[260px] w-full sm:h-[300px]"
          />
          <span className="pointer-events-none absolute top-3 left-3 rounded-full border border-lux-cream/20 bg-lux-ink/70 px-2.5 py-1 text-[11px] font-semibold text-lux-cream backdrop-blur-lux-sm">
            {T.ratio}
          </span>
        </div>

        <figure className="flex shrink-0 flex-row items-end gap-3 sm:w-[132px] sm:flex-col sm:items-stretch">
          <CropperPreview
            ref={previewRef}
            className="aspect-[3/4] w-[132px] overflow-hidden rounded-lg border border-lux-gold/30 bg-lux-surface-1 sm:w-full"
          />
          <figcaption className="text-[11px] font-semibold tracking-[0.08em] text-lux-muted uppercase">
            {T.preview.title}
          </figcaption>
        </figure>
      </div>

      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="min-w-0 truncate text-lux-muted">
          {T.file} :{" "}
          <span className="text-lux-text-soft">{source.file.name}</span>
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={clear}
          className="h-8 shrink-0 gap-1.5 rounded-md px-2.5 text-xs font-semibold text-lux-alert-soft/75 hover:bg-lux-alert/12 hover:text-lux-alert-soft"
        >
          <Trash2Icon aria-hidden="true" className="size-3.5" />
          {T.remove}
        </Button>
      </div>
    </div>
  )
}
