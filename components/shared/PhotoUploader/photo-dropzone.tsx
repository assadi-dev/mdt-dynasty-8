"use client"

import { useDropzone } from "@uppy/react"
import { ImagePlusIcon, type LucideIcon } from "lucide-react"
import { useState, type ClipboardEvent } from "react"

import { cn } from "@/lib/utils"

import type { PhotoDropzoneLabels, PhotoUploaderClassNames } from "./types"

// La zone de dépôt, par le hook `useDropzone` d'Uppy : un clic ouvre le sélecteur de fichiers, un dépôt
// ou un collage (Ctrl / ⌘ + V quand la zone a le focus) envoie les fichiers à Uppy, qui les contrôle.
// À poser dans un `UppyContextProvider`.
export function PhotoDropzone({
  labels,
  classNames,
  icon: Icon = ImagePlusIcon,
  isFull = false,
  invalid,
  disabled,
  describedBy,
  onBatchStart,
  onPaste,
}: {
  labels: PhotoDropzoneLabels
  classNames?: PhotoUploaderClassNames
  // L'icône de la zone : une image par défaut, autre chose pour un fichier qui n'est pas une photo (un document).
  icon?: LucideIcon
  // La liste est pleine : un clic n'ouvre plus le sélecteur, la zone le dit à la place du collage. Absent : la
  // zone n'est jamais pleine (une photo unique).
  isFull?: boolean
  invalid: boolean
  disabled: boolean
  describedBy?: string
  // Un nouveau lot de fichiers commence (dépôt ou sélecteur) : les refus du précédent s'effacent.
  onBatchStart: () => void
  onPaste: (files: File[]) => void
}) {
  const [isDragging, setIsDragging] = useState(false)
  const { getRootProps, getInputProps } = useDropzone({
    noClick: disabled || isFull,
    onDragEnter: () => setIsDragging(true),
    onDragLeave: () => setIsDragging(false),
    onDrop: () => {
      setIsDragging(false)
      onBatchStart()
    },
    onFileInputChange: onBatchStart,
  })

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    const files = Array.from(event.clipboardData.files)
    if (files.length === 0) return
    event.preventDefault()
    onPaste(files)
  }

  return (
    <>
      <input
        {...getInputProps()}
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        className="hidden"
      />
      <div
        {...getRootProps()}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={labels.dropTitle}
        aria-disabled={disabled || isFull || undefined}
        aria-describedby={describedBy}
        data-dragging={isDragging || undefined}
        data-invalid={invalid || undefined}
        onPaste={handlePaste}
        className={cn(
          // Les enfants ne captent pas le pointeur : « entrer » et « quitter » ne concernent que la zone.
          "flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 p-4 text-center outline-none *:pointer-events-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 data-[dragging]:bg-muted data-[invalid]:border-destructive",
          classNames?.dropzone
        )}
      >
        <Icon
          aria-hidden="true"
          className={cn("size-7 text-muted-foreground", classNames?.dropIcon)}
        />
        <span className={cn("text-sm font-semibold", classNames?.dropTitle)}>
          {labels.dropTitle}
        </span>
        <span
          className={cn("text-xs text-muted-foreground", classNames?.dropPaste)}
        >
          {isFull ? (labels.dropFull ?? labels.dropPaste) : labels.dropPaste}
        </span>
        <span
          className={cn(
            "text-[11px] text-muted-foreground",
            classNames?.dropFormats
          )}
        >
          {labels.dropFormats}
        </span>
      </div>
    </>
  )
}
