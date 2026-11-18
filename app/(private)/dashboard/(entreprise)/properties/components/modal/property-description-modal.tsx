"use client"

import { PenLineIcon } from "lucide-react"
import { useState, type FormEvent } from "react"

import { LUX_RICH_TEXT } from "@/components/shared/Inputs/lux-field"
import { FormModalContent } from "@/components/shared/Modals/form-modal-content"
import { RichTextEditor } from "@/components/shared/RichText/rich-text-editor"
import { Button } from "@/components/ui/button"
import { MODAL } from "@/constants/modal"
import { PROPERTY } from "@/constants/property"
import { useModalController } from "@/hooks/use-modal-controller"

// L'habillage lux, avec une zone de saisie haute : 24 rem au moins (7 rem par défaut), éditable sur toute sa hauteur. Elle
// grandit avec le texte jusqu'à 55 % de la hauteur de l'écran, puis défile (`RichTextEditor`).
const EDITOR_CLASS_NAMES = { ...LUX_RICH_TEXT, content: "min-h-96" }

// Contenu de la fenêtre où l'on rédige la description d'un bien, à passer à
// `useModalController().open()`. Un éditeur de texte riche (`RichTextEditor`) : la page donne le texte de départ
// (`initialValue`) et reçoit le texte validé (`onSave`), tous deux en **Markdown**.
//
// La saisie est un brouillon : « Valider » la remet à la page et ferme la fenêtre, « Annuler » (ou la
// croix, Échap) l'abandonne. Un clic à côté ne ferme pas la fenêtre (`disablePointerDismissal`, à
// poser à l'ouverture) : le texte ne se perd pas sur un faux clic.
//
// Aucune limite de longueur (le DTO n'en pose pas) ; « Effacer le contenu », dans la barre de l'éditeur, vide le brouillon.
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
        <RichTextEditor
          value={draft}
          onChange={setDraft}
          aria-label={PROPERTY.form.descriptionModal.label}
          hint={PROPERTY.form.descriptionModal.hint}
          classNames={EDITOR_CLASS_NAMES}
          autoFocus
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
