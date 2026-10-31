"use client"

import type { PhotoCropperController } from "@/hooks/use-photo-cropper"

import { PhotoCropperEditor } from "./photo-cropper-editor"
import { PhotoDropzone } from "./photo-dropzone"

// Le choix et le recadrage d'une photo, pour tout écran qui en a une : le bandeau de dépôt tant qu'aucune
// photo n'est choisie, puis le recadrage avec son aperçu. L'état et le recadrage vivent dans le contrôleur
// (`usePhotoCropper`), que l'écran garde pour demander la photo recadrée à l'envoi (`controller.crop()`).
//  - `placeholder` : ce qui s'affiche sous le bandeau tant qu'aucune photo n'est choisie (le cadre d'initiales,
//    la photo actuelle…), propre à l'écran ;
//  - `disabled` : lecture seule (pas le droit de changer la photo).
// Un refus de fichier (format, taille) ou un recadrage raté s'écrit sous le champ (`controller.error`).
export function PhotoCropperField({
  controller,
  placeholder,
  disabled = false,
}: {
  controller: PhotoCropperController
  placeholder?: React.ReactNode
  disabled?: boolean
}) {
  const { source, error } = controller

  return (
    <div className="flex flex-col gap-3">
      {source ? (
        <PhotoCropperEditor
          controller={controller}
          source={source}
          disabled={disabled}
        />
      ) : (
        <>
          <PhotoDropzone controller={controller} disabled={disabled} />
          {placeholder}
        </>
      )}
      {error ? (
        <p role="alert" className="text-sm text-lux-alert-soft">
          {error}
        </p>
      ) : null}
    </div>
  )
}
