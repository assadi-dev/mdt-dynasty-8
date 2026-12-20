"use client"

import { BO_PHOTO_DROPZONE } from "@/components/shared/Inputs/bo-field"
import { PhotoUploader } from "@/components/shared/PhotoUploader/photo-uploader"
import type { PhotoUploaderLabels } from "@/components/shared/PhotoUploader/types"
import { SaveButton } from "@/components/shared/SaveButton/save-button"
import { Button } from "@/components/ui/button"
import { DECORATOR } from "@/constants/decorator"
import { MODAL } from "@/constants/modal"
import {
  DECORATOR_WORK_MAX_SIZE,
  DECORATOR_WORKS_MAX,
  type DecoratorWork,
} from "@/features/decorators/dto/schema"
import { UPLOAD_MIME_TYPES } from "@/features/uploads/dto/schema"

import { useDecoratorWorksForm } from "../../hooks/use-decorator-works-form"

const ACCEPT = Object.keys(UPLOAD_MIME_TYPES)
// En mégaoctets ronds : `formatFileSize` écrirait « 2.0 Mo ».
const MAX_SIZE = `${DECORATOR_WORK_MAX_SIZE / (1024 * 1024)} Mo`
const T = DECORATOR.works.manage.photos
const LABELS: PhotoUploaderLabels = {
  ...T,
  dropFull: T.dropFull(DECORATOR_WORKS_MAX),
  dropFormats: T.dropFormats(MAX_SIZE),
  count: (count) => T.count(count, DECORATOR_WORKS_MAX),
  rejected: {
    ...T.rejected,
    size: (name) => T.rejected.size(name, MAX_SIZE),
    count: (name) => T.rejected.count(name, DECORATOR_WORKS_MAX),
  },
}

// Le corps et le pied de « Gérer les images » : dépôt, collage, réordonnancement et retrait (`PhotoUploader`), puis
// « Annuler » / « Enregistrer ». La première image est l'affiche de la fiche.
export function DecoratorWorksForm({
  decoratorId,
  works,
  onClose,
}: {
  decoratorId: string
  works: DecoratorWork[]
  // Revenir à la fiche : après « Annuler », ou un enregistrement réussi.
  onClose: () => void
}) {
  const form = useDecoratorWorksForm({ decoratorId, works, onSaved: onClose })

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-4">
        <PhotoUploader
          value={form.photos}
          onChange={form.setPhotos}
          accept={ACCEPT}
          maxFileSize={DECORATOR_WORK_MAX_SIZE}
          maxFiles={DECORATOR_WORKS_MAX}
          pageRows={2}
          labels={LABELS}
          classNames={BO_PHOTO_DROPZONE}
          disabled={form.isBusy}
        />
      </div>
      <div className="flex justify-end gap-2.5 border-t border-border px-5 py-3.5">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={form.isBusy}
        >
          {MODAL.button.cancel}
        </Button>
        <SaveButton
          onSave={form.save}
          onWaitingChange={form.setWaiting}
          isPending={form.isPending}
          disabled={!form.isDirty}
        />
      </div>
    </>
  )
}
