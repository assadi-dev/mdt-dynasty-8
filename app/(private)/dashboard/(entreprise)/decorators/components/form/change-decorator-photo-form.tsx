"use client"

import { CheckIcon, Trash2Icon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { ServerErrorAlert } from "@/components/shared/Inputs/server-error-alert"
import { PhotoCropperField } from "@/components/shared/PhotoCropper/photo-cropper-field"
import { Button } from "@/components/ui/button"
import { DECORATOR } from "@/constants/decorator"
import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import type { Decorator } from "@/features/decorators/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"
import { toFullName, toInitials } from "@/lib/full-name"

import { useChangeDecoratorPhotoForm } from "../../hooks/use-change-decorator-photo-form"
import { DecoratorPhotoFrame } from "./decorator-photo-frame"

// Formulaire « Changer la photo » : le dépôt et le recadrage 3:4 avec aperçu (`PhotoCropperField`), sous lequel
// s'affiche la photo actuelle (ou les initiales) tant qu'aucune nouvelle photo n'est choisie. « Enregistrer la
// photo » n'est actif qu'une fois une photo choisie ; « Retirer la photo » supprime l'actuelle. Pendant
// l'envoi, la fenêtre ne se ferme pas (`useModalLock`).
export function ChangeDecoratorPhotoForm({
  decorator,
  onSuccess,
}: {
  decorator: Decorator
  onSuccess: () => void
}) {
  const { photo, submit, remove, isPending, serverError } =
    useChangeDecoratorPhotoForm({ decorator, onSuccess })
  useModalLock(isPending)

  const placeholder = (
    <div className="flex items-center gap-4">
      <DecoratorPhotoFrame
        src={decorator.photoUrl}
        alt={toFullName(decorator)}
        initials={toInitials(decorator)}
      />
      <span className="text-xs text-lux-muted">
        {decorator.photoUrl
          ? DECORATOR.form.photo.current
          : DECORATOR.form.photo.emptyTitle}
      </span>
    </div>
  )

  return (
    <div className="flex flex-col gap-5">
      <PhotoCropperField controller={photo} placeholder={placeholder} />

      <ServerErrorAlert message={serverError} placement="below" />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {decorator.photoUrl && !photo.source ? (
          <Button
            type="button"
            variant="ghost"
            onClick={remove}
            disabled={isPending}
            className="h-10 gap-2 rounded-md px-4 font-semibold text-lux-alert-soft/75 hover:bg-lux-alert/12 hover:text-lux-alert-soft"
          >
            <Trash2Icon aria-hidden="true" />
            {PHOTO_CROPPER.remove}
          </Button>
        ) : null}
        <Button
          type="button"
          onClick={submit}
          disabled={isPending || !photo.source}
          className="h-10 rounded-md px-5 font-semibold"
        >
          {isPending ? <LoaderSpinner /> : <CheckIcon />}
          {isPending
            ? DECORATOR.photoModal.saving
            : DECORATOR.photoModal.submit}
        </Button>
      </div>
    </div>
  )
}
