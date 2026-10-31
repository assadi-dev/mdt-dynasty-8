"use client"

import { PenLineIcon } from "lucide-react"
import { useState, type FormEvent } from "react"

import { LUX_TEXTAREA } from "@/components/shared/Inputs/lux-field"
import { FormModalContent } from "@/components/shared/Modals/form-modal-content"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { MODAL } from "@/constants/modal"
import { PROPERTY } from "@/constants/property"
import { PROPERTY_DESCRIPTION_MAX_LENGTH } from "@/features/properties/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

// Contenu de la fenêtre où l'on rédige la description d'un bien, à passer à
// `useModalController().open()`. Une zone de texte de 5 lignes, sans redimensionnement.
//
// PROVISOIRE : un éditeur de texte riche (markdown) la remplacera. Seul ce fichier change : la page
// donne le texte de départ (`initialValue`) et reçoit le texte validé (`onSave`).
//
// La saisie est un brouillon : « Valider » la remet à la page et ferme la fenêtre, « Annuler » (ou la
// croix, Échap) l'abandonne. Un clic à côté ne ferme pas la fenêtre (`disablePointerDismissal`, à
// poser à l'ouverture) : le texte ne se perd pas sur un faux clic.
export function PropertyDescriptionModal({
  initialValue,
  onSave,
}: {
  initialValue: string
  onSave: (value: string) => void
}) {
  const { close } = useModalController()
  const [draft, setDraft] = useState(initialValue)

  function submit(event: FormEvent) {
    event.preventDefault()
    onSave(draft)
    close()
  }

  return (
    <FormModalContent
      icon={PenLineIcon}
      title={PROPERTY.form.descriptionModal.title}
      description={PROPERTY.form.descriptionModal.description}
    >
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          aria-label={PROPERTY.form.descriptionModal.label}
          maxLength={PROPERTY_DESCRIPTION_MAX_LENGTH}
          rows={5}
          autoFocus
          // `field-sizing-fixed` : le `Textarea` de shadcn grandit avec son contenu
          // (`field-sizing-content`, qui ignore `rows`) ; ici la hauteur est celle de 5 lignes.
          className={cn(
            LUX_TEXTAREA.className,
            "field-sizing-fixed min-h-0 resize-none"
          )}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={close}
            className="h-10 rounded-md px-5"
          >
            {MODAL.button.cancel}
          </Button>
          <Button type="submit" className="h-10 rounded-md px-5 font-semibold">
            {PROPERTY.form.descriptionModal.confirm}
          </Button>
        </div>
      </form>
    </FormModalContent>
  )
}
