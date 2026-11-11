"use client"

import { Controller } from "react-hook-form"

import { BO_PHOTOS } from "@/components/shared/Inputs/bo-field"
import { PhotoUploader } from "@/components/shared/PhotoUploader/photo-uploader"
import type { PhotoUploaderLabels } from "@/components/shared/PhotoUploader/types"
import { PROPERTY } from "@/constants/property"
import {
  PROPERTY_PHOTO_MAX_SIZE,
  PROPERTY_PHOTO_MIME_TYPES,
  PROPERTY_PHOTOS_MAX,
} from "@/features/property-photos/dto/schema"
import { formatFileSize } from "@/lib/utils"

import type { PropertyStepProps } from "../../../types/property-step"

// Les textes de `PhotoUploader` : ceux de l'étape, avec les règles (poids, plafond) qui viennent de la
// feature `property-photos`.
const MAX_SIZE = formatFileSize(PROPERTY_PHOTO_MAX_SIZE)
const T = PROPERTY.photos
const PHOTO_LABELS: PhotoUploaderLabels = {
  ...T,
  dropFull: T.dropFull(PROPERTY_PHOTOS_MAX),
  dropFormats: T.dropFormats(MAX_SIZE),
  rejected: {
    ...T.rejected,
    size: (name) => T.rejected.size(name, MAX_SIZE),
    count: (name) => T.rejected.count(name, PROPERTY_PHOTOS_MAX),
  },
}

// L'étape 4, « Photos » (maquette `ldTRd`) : la zone de dépôt et la galerie, dans un seul composant
// (`PhotoUploader`) branché sur le champ `photos`. La première photo est la couverture du bien, que
// l'aperçu de la fiche montre. Au moins une photo est exigée : l'erreur du schéma s'affiche sous la zone,
// dans un composant « Empty » (icône et message).
//
// Les photos sont pour l'instant des fichiers locaux (aperçu `blob:`) : leur envoi vers le stockage, qui
// donnera à chacune l'id de son média, viendra avec la feature `storage`.
export function PropertyStepPhotos({ control }: PropertyStepProps) {
  return (
    <Controller
      control={control}
      name="photos"
      render={({ field, fieldState }) => (
        <PhotoUploader
          value={field.value}
          onChange={field.onChange}
          accept={PROPERTY_PHOTO_MIME_TYPES}
          maxFileSize={PROPERTY_PHOTO_MAX_SIZE}
          maxFiles={PROPERTY_PHOTOS_MAX}
          // Deux rangées par page : le nombre de photos suit les colonnes que la largeur laisse passer (cf. `BO_PHOTOS.grid`).
          pageRows={2}
          labels={PHOTO_LABELS}
          classNames={BO_PHOTOS}
          error={fieldState.error?.message}
        />
      )}
    />
  )
}
