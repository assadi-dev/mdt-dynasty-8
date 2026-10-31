"use client"

import { UppyContextProvider } from "@uppy/react"

import { BO_PHOTO_DROPZONE } from "@/components/shared/Inputs/bo-field"
import { PhotoDropzone } from "@/components/shared/PhotoUploader/photo-dropzone"
import type { PhotoDropzoneLabels } from "@/components/shared/PhotoUploader/types"
import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import {
  toMegabytes,
  type PhotoCropperController,
} from "@/hooks/use-photo-cropper"

import { usePhotoDrop } from "./hooks/use-photo-drop"

// La zone de dépôt d'**une** photo : la même que celle des photos d'un bien (`PhotoDropzone`, éditeur de bien),
// au contour pointillé (`BO_PHOTO_DROPZONE`) — un clic ouvre le sélecteur de fichiers, on y glisse une image, on
// y colle (Ctrl / ⌘ + V quand elle a le focus), au clavier Entrée ouvre le sélecteur. Uppy est la porte
// d'entrée (`usePhotoDrop`) ; le fichier reçu part à `controller.select`, qui juge le format et la taille et
// affiche le recadrage. `invalid` colore le contour (la raison s'écrit sous la zone), `disabled` : lecture seule.
export function PhotoCropperDropzone({
  controller,
  disabled = false,
  invalid = false,
  describedBy,
}: {
  controller: PhotoCropperController
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
}) {
  const { select, clearError, accept, maxSize } = controller
  const T = PHOTO_CROPPER.dropzone
  const drop = usePhotoDrop({
    accept,
    // Une zone en lecture seule ne prend rien, même déposé dessus.
    onFile: (file) => {
      if (!disabled) select(file)
    },
  })

  const labels: PhotoDropzoneLabels = {
    dropTitle: T.title,
    dropPaste: T.paste,
    dropFormats: `${T.formats} · ${toMegabytes(maxSize)} ${T.maxSize}`,
  }

  return (
    <UppyContextProvider uppy={drop.uppy}>
      <PhotoDropzone
        labels={labels}
        classNames={BO_PHOTO_DROPZONE}
        invalid={invalid}
        disabled={disabled}
        describedBy={describedBy}
        onBatchStart={clearError}
        onPaste={(files) => {
          if (disabled) return
          clearError()
          drop.addFiles(files, "paste")
        }}
      />
    </UppyContextProvider>
  )
}
