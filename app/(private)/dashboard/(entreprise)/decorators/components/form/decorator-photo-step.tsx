"use client"

import { useWatch, type Control } from "react-hook-form"

import { PhotoCropperField } from "@/components/shared/PhotoCropper/photo-cropper-field"
import { Button } from "@/components/ui/button"
import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import { DECORATOR } from "@/constants/decorator"
import type { DecoratorFormDto } from "@/features/decorators/dto/schema"
import type { PhotoCropperController } from "@/hooks/use-photo-cropper"
import { toInitials } from "@/lib/full-name"

import { DecoratorPhotoFrame } from "./decorator-photo-frame"

// Étape 3 du formulaire : la photo, facultative. Le bandeau de dépôt puis le recadrage 3:4 avec son aperçu
// (`PhotoCropperField`, commun aux pages qui ont une photo). Tant qu'aucune photo n'est choisie, dessous :
//  - un ajout (ou une fiche sans photo) : le cadre d'initiales, qui dit qu'on peut finir sans photo — « Ajouter
//    le décorateur » reste actif ;
//  - une modification : la photo actuelle, qu'on peut retirer (puis conserver à nouveau tant qu'on n'a pas
//    enregistré).
// `disabled` : lecture seule (modification sans `decorator:update-photo`).
export function DecoratorPhotoStep({
  control,
  photo,
  currentPhotoUrl,
  isPhotoRemoved,
  hasPhoto,
  onRemoveCurrent,
  onKeepCurrent,
  disabled = false,
}: {
  control: Control<DecoratorFormDto>
  photo: PhotoCropperController
  // La photo actuelle du décorateur (modification), `null` si elle n'en a pas ou qu'elle est retirée.
  currentPhotoUrl: string | null
  isPhotoRemoved: boolean
  // Le décorateur a une photo enregistrée (retirée ou non).
  hasPhoto: boolean
  onRemoveCurrent: () => void
  onKeepCurrent: () => void
  disabled?: boolean
}) {
  const T = DECORATOR.form.photo
  const [firstName = "", lastName = ""] = useWatch({
    control,
    name: ["firstName", "lastName"],
  })
  const initials = toInitials({ firstName, lastName })

  const placeholder = currentPhotoUrl ? (
    <div className="flex items-center gap-4">
      <DecoratorPhotoFrame src={currentPhotoUrl} alt={T.current} />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <span className="text-[13.5px] font-semibold text-foreground">
          {T.current}
        </span>
        {disabled ? (
          <span className="text-xs text-muted-foreground">{T.readOnly}</span>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemoveCurrent}
            className="-ml-2.5 h-8 rounded-md px-2.5 text-xs font-semibold text-danger-text/75 hover:bg-danger/12 hover:text-danger-text"
          >
            {PHOTO_CROPPER.remove}
          </Button>
        )}
      </div>
    </div>
  ) : (
    <div className="flex items-center gap-4">
      <DecoratorPhotoFrame initials={initials} />
      <div className="flex min-w-0 flex-col items-start gap-1.5">
        <span className="text-[13.5px] font-semibold text-foreground">
          {isPhotoRemoved ? T.removed : T.emptyTitle}
        </span>
        {isPhotoRemoved ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onKeepCurrent}
            className="-ml-2.5 h-8 rounded-md px-2.5 text-xs font-semibold text-gold hover:bg-primary/12 hover:text-gold-soft"
          >
            {T.restore}
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">
            {disabled && hasPhoto ? T.readOnly : T.emptyDescription}
          </span>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h3 className="text-[13.5px] font-semibold text-foreground">
          {T.title}
        </h3>
        <span className="rounded-full border border-foreground/12 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {T.optional}
        </span>
      </div>
      <PhotoCropperField
        controller={photo}
        disabled={disabled}
        placeholder={placeholder}
      />
    </div>
  )
}
