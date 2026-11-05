"use client"

import { CheckIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD, LUX_SWITCH } from "@/components/shared/Inputs/lux-field"
import { SwitchField } from "@/components/shared/Inputs/switch-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { PROPERTY_TYPE } from "@/constants/property-type"
import {
  PROPERTY_TYPE_NAME_MAX_LENGTH,
  type PropertyType,
} from "@/features/property-types/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { usePropertyTypeForm } from "../../hooks/use-property-type-form"

// Formulaire d'ajout (sans `type`) ou de modification d'un type de bien : le nom et la visibilité dans le
// catalogue (l'ordre d'affichage des types est géré ailleurs). Les champs entrent en cascade à l'ouverture de la fenêtre. Un seul bouton : la croix de la fenêtre la ferme. Pendant
// l'envoi, la fenêtre qui le porte ne se ferme pas (`useModalLock`).
export function PropertyTypeForm({
  type,
  onSuccess,
}: {
  type?: PropertyType
  onSuccess: () => void
}) {
  const { form, onSubmit, isPending } = usePropertyTypeForm({ type, onSuccess })
  useModalLock(isPending)
  const { isDirty } = form.formState
  // Une modification sans changement n'a rien à enregistrer.
  const isSubmitDisabled = isPending || (type !== undefined && !isDirty)

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
        <RevealItem>
          <InputField
            control={form.control}
            name="name"
            label={PROPERTY_TYPE.form.name}
            placeholder={PROPERTY_TYPE.form.namePlaceholder}
            maxLength={PROPERTY_TYPE_NAME_MAX_LENGTH}
            autoComplete="off"
            required
            {...LUX_FIELD}
          />
        </RevealItem>

        <RevealItem>
          <SwitchField
            control={form.control}
            name="isVisible"
            label={PROPERTY_TYPE.form.isVisible}
            hint={PROPERTY_TYPE.form.isVisibleHint}
            {...LUX_SWITCH}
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
            ? PROPERTY_TYPE.button.saving
            : type
              ? PROPERTY_TYPE.button.submitUpdate
              : PROPERTY_TYPE.button.submitCreate}
        </Button>
      </div>
    </form>
  )
}
