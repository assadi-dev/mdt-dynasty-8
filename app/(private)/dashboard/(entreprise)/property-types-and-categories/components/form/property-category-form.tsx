"use client"

import { CheckIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { PROPERTY_CATEGORY } from "@/constants/property-category"
import {
  PROPERTY_CATEGORY_NAME_MAX_LENGTH,
  type PropertyCategory,
} from "@/features/property-categories/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { usePropertyCategoryForm } from "../../hooks/use-property-category-form"

// Formulaire d'ajout (sans `category`) ou de modification d'une catégorie de bien : le nom, seul champ. Il
// entre à l'ouverture de la fenêtre. Un seul bouton : la croix de la fenêtre la ferme. Pendant l'envoi, la
// fenêtre qui le porte ne se ferme pas (`useModalLock`).
export function PropertyCategoryForm({
  category,
  onSuccess,
}: {
  category?: PropertyCategory
  onSuccess: () => void
}) {
  const { form, onSubmit, isPending } = usePropertyCategoryForm({
    category,
    onSuccess,
  })
  useModalLock(isPending)
  const { isDirty } = form.formState
  // Une modification sans changement n'a rien à enregistrer.
  const isSubmitDisabled = isPending || (category !== undefined && !isDirty)

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
        <RevealItem>
          <InputField
            control={form.control}
            name="name"
            label={PROPERTY_CATEGORY.form.name}
            placeholder={PROPERTY_CATEGORY.form.namePlaceholder}
            maxLength={PROPERTY_CATEGORY_NAME_MAX_LENGTH}
            autoComplete="off"
            required
            {...LUX_FIELD}
          />
        </RevealItem>
      </Reveal>

      <div className="flex sm:justify-end">
        <Button
          type="submit"
          disabled={isSubmitDisabled}
          className="h-10 rounded-md px-5 font-semibold max-sm:w-full"
        >
          {isPending ? <LoaderSpinner /> : <CheckIcon />}
          {isPending
            ? PROPERTY_CATEGORY.button.saving
            : category
              ? PROPERTY_CATEGORY.button.submitUpdate
              : PROPERTY_CATEGORY.button.submitCreate}
        </Button>
      </div>
    </form>
  )
}
