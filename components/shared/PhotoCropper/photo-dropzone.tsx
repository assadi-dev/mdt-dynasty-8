"use client"

import { ImagePlusIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import type { PhotoCropperController } from "@/hooks/use-photo-cropper"
import { cn } from "@/lib/utils"

const megabytes = (bytes: number) => Math.round(bytes / (1024 * 1024))

// Le bandeau de dépôt d'une photo : on y glisse une image, on la colle (Ctrl / ⌘ + V, n'importe où dans la
// fenêtre tant que le bandeau est affiché) ou on la choisit par « Parcourir ». Le fichier part au
// contrôleur (`select`), qui vérifie le format et la taille et affiche le recadrage.
export function PhotoDropzone({
  controller,
  disabled = false,
}: {
  controller: PhotoCropperController
  disabled?: boolean
}) {
  const { select, accept, maxSize } = controller
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    if (disabled) return
    const onPaste = (event: ClipboardEvent) => {
      const image = Array.from(event.clipboardData?.files ?? []).find((file) =>
        file.type.startsWith("image/")
      )
      if (!image) return
      event.preventDefault()
      select(image)
    }
    document.addEventListener("paste", onPaste)
    return () => document.removeEventListener("paste", onPaste)
  }, [disabled, select])

  return (
    <div
      role="group"
      aria-label={PHOTO_CROPPER.dropzone.title}
      data-dragging={isDragging || undefined}
      onDragOver={(event) => {
        if (disabled) return
        event.preventDefault()
        setIsDragging(true)
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setIsDragging(false)
        if (!disabled) select(event.dataTransfer.files[0])
      }}
      className={cn(
        "flex flex-col items-start gap-3 rounded-xl border border-dashed border-lux-cream/20 bg-lux-surface-1 px-4 py-3.5 transition-colors sm:flex-row sm:items-center",
        "data-[dragging]:border-lux-gold/60 data-[dragging]:bg-lux-gold/8",
        disabled && "opacity-60"
      )}
    >
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-lg bg-lux-gold/12 text-lux-gold"
      >
        <ImagePlusIcon className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[13.5px] font-semibold text-lux-cream">
          {PHOTO_CROPPER.dropzone.title}
        </span>
        <span className="text-xs text-lux-muted">
          {PHOTO_CROPPER.dropzone.formats} · {megabytes(maxSize)} Mo{" "}
          {PHOTO_CROPPER.dropzone.maxSize}
        </span>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept.join(",")}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(event) => {
          select(event.target.files?.[0])
          // Le même fichier peut être rechoisi après avoir été retiré.
          event.target.value = ""
        }}
      />
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="h-9 shrink-0 rounded-md border-lux-gold/50 bg-transparent px-4 text-lux-gold hover:bg-lux-gold/12 hover:text-lux-gold-soft dark:border-lux-gold/50 dark:bg-transparent dark:hover:bg-lux-gold/12"
      >
        {PHOTO_CROPPER.dropzone.browse}
      </Button>
    </div>
  )
}
