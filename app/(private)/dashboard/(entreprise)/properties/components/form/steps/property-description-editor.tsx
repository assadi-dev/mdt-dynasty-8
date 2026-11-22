"use client"

import { PenLineIcon } from "lucide-react"
import { useMemo } from "react"
import { Controller, type Control } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { PROPERTY } from "@/constants/property"
import type { CreatePropertyDto } from "@/features/properties/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { markdownToPlainText } from "@/lib/tiptap"

import { PropertyDescriptionModal } from "../../modal/property-description-modal"

// La ligne de la description (maquette : « Texte de présentation », son explication et le bouton
// « Rédiger »). « Rédiger » (« Modifier » quand il y a déjà un texte, dont le nombre de caractères s'affiche sous la
// ligne) ouvre la fenêtre de rédaction par le `ModalProvider`. Le texte validé (du Markdown) rejoint le formulaire ;
// abandonné, le formulaire n'est pas touché.
function DescriptionRow({
  value,
  onSave,
}: {
  value: string
  onSave: (value: string) => void
}) {
  const modal = useModalController()
  // Les caractères que l'on lit : le texte sans sa syntaxe Markdown (`**`, `##`…) ni les sauts entre deux blocs.
  const count = useMemo(
    () => markdownToPlainText(value).replace(/\n/g, "").length,
    [value]
  )

  // Un clic à côté ne ferme pas la fenêtre : le texte en cours ne se perd pas sur un faux clic.
  const openEditor = () =>
    modal.open({
      components: (
        <PropertyDescriptionModal initialValue={value} onSave={onSave} />
      ),
      // `lg` (32 rem) élargi à 42 rem : un éditeur de texte riche a besoin de largeur (la barre d'outils tient sur une ligne).
      size: "lg",
      contentClassName: "sm:max-w-2xl",
      disablePointerDismissal: true,
    })

  return (
    <div>
      <div className="flex items-center gap-3.5">
        <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <p className="text-[13.5px] leading-4 font-semibold text-foreground">
            {PROPERTY.form.description}
          </p>
          <p className="text-xs leading-[15px] text-muted-foreground">
            {PROPERTY.form.descriptionHint}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          aria-haspopup="dialog"
          onClick={openEditor}
          className="h-[34px] shrink-0 gap-2 rounded-[10px] border-foreground/12 bg-background px-3.5 text-[13px] font-medium text-foreground hover:bg-foreground/8 dark:border-foreground/12 dark:bg-background dark:hover:bg-foreground/8"
        >
          <PenLineIcon className="size-[15px]" />
          {value ? PROPERTY.form.edit : PROPERTY.form.write}
        </Button>
      </div>
      {count > 0 ? (
        <p className="mt-3 text-[12.5px] text-fg-2 tabular-nums">
          {PROPERTY.form.descriptionCount(count)}
        </p>
      ) : null}
    </div>
  )
}

// La description du bien, rédigée dans une fenêtre. Branchée sur le champ `description` du
// formulaire par un `Controller` (le `ref` de `useController` ferait râler la règle
// `react-hooks/refs`, comme pour `InputField`).
export function PropertyDescriptionEditor({
  control,
}: {
  control: Control<CreatePropertyDto>
}) {
  return (
    <Controller
      control={control}
      name="description"
      render={({ field }) => (
        <DescriptionRow value={field.value ?? ""} onSave={field.onChange} />
      )}
    />
  )
}
