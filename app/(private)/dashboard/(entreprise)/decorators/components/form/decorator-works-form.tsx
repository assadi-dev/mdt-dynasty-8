"use client"

import { SaveButton } from "@/components/shared/SaveButton/save-button"
import { Button } from "@/components/ui/button"
import { MODAL } from "@/constants/modal"
import type { DecoratorWork } from "@/features/decorators/dto/schema"

import { useDecoratorWorksForm } from "../../hooks/use-decorator-works-form"
import { DecoratorWorksUploader } from "./decorator-works-uploader"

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
        <DecoratorWorksUploader
          value={form.photos}
          onChange={form.setPhotos}
          pageRows={2}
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
