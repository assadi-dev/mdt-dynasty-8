"use client"

import { CheckIcon, PenLineIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useId, useState } from "react"
import { useWatch, type Control } from "react-hook-form"

import { BO_TEXTAREA } from "@/components/shared/Inputs/bo-field"
import { TextareaField } from "@/components/shared/Inputs/textarea-field"
import { Button } from "@/components/ui/button"
import { PROPERTY } from "@/constants/property"
import {
  PROPERTY_DESCRIPTION_MAX_LENGTH,
  type CreatePropertyDto,
} from "@/features/properties/dto/schema"
import { EASE_OUT } from "@/lib/animation"

// La description du bien, rédigée en ligne (maquette : « Rédaction en ligne, sans quitter
// l'étape », à la place de la fenêtre plein écran de la V1). Fermée : le titre, l'explication et
// « Rédiger » (« Modifier » quand il y a déjà un texte, qui s'aperçoit sur deux lignes). Ouverte :
// la zone de texte se déplie sous la ligne et le bouton devient « Terminer ». La maquette ne
// dessine que l'état fermé : l'état ouvert est déduit (`decisions/biens.md`).
export function PropertyDescriptionEditor({
  control,
}: {
  control: Control<CreatePropertyDto>
}) {
  const [open, setOpen] = useState(false)
  const description = useWatch({ control, name: "description" }) ?? ""
  const editorId = useId()
  const label = open
    ? PROPERTY.form.done
    : description
      ? PROPERTY.form.edit
      : PROPERTY.form.write
  const Icon = open ? CheckIcon : PenLineIcon

  return (
    <div>
      <div className="flex items-center gap-3.5">
        <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <p className="text-[13.5px] leading-4 font-semibold text-lux-cream">
            {PROPERTY.form.description}
          </p>
          <p className="text-xs leading-[15px] text-lux-muted">
            {PROPERTY.form.descriptionHint}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          aria-expanded={open}
          aria-controls={editorId}
          onClick={() => setOpen((previous) => !previous)}
          className="h-[34px] shrink-0 gap-2 rounded-[10px] border-lux-cream/12 bg-lux-ink px-3.5 text-[13px] font-medium text-lux-cream hover:bg-lux-cream/8 dark:border-lux-cream/12 dark:bg-lux-ink dark:hover:bg-lux-cream/8"
        >
          <Icon className="size-[15px]" />
          {label}
        </Button>
      </div>

      {/* Sans contenu, ce conteneur n'a aucune hauteur et ne laisse aucun espace sous la ligne :
          l'écart de 12 px est porté par ce que l'on déplie (`mt-3`). */}
      <div id={editorId}>
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              key="editor"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              // Le halo de focus de la zone de texte dépasse : il garde sa place malgré le
              // `overflow-hidden` (marge négative égale au padding sur les côtés et dessous ; dessus,
              // `mt-2` + le padding font l'écart de 12 px sous la ligne).
              className="-mx-1 mt-2 -mb-1 overflow-hidden p-1"
            >
              <TextareaField
                control={control}
                name="description"
                label={PROPERTY.form.description}
                maxLength={PROPERTY_DESCRIPTION_MAX_LENGTH}
                rows={6}
                {...BO_TEXTAREA}
                // Le titre de la ligne au-dessus nomme déjà la zone : le libellé ne sert qu'au
                // lecteur d'écran.
                labelClassName="sr-only"
              />
            </motion.div>
          ) : description ? (
            <motion.p
              key="preview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mt-3 line-clamp-2 text-[12.5px] text-lux-text-soft"
            >
              {description}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}
