"use client"

import { CheckIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD, LUX_TEXTAREA } from "@/components/shared/Inputs/lux-field"
import { TextareaField } from "@/components/shared/Inputs/textarea-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { ZONE } from "@/constants/zone"
import {
  ZONE_DESCRIPTION_MAX_LENGTH,
  ZONE_NAME_MAX_LENGTH,
  type Zone,
} from "@/features/zones/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { useZoneForm } from "../../hooks/use-zone-form"

// Formulaire d'ajout (sans `zone`) ou de modification d'un secteur : le nom et la description facultative.
// Les champs entrent en cascade à l'ouverture de la fenêtre. Un seul bouton : la croix de la fenêtre la
// ferme. Pendant l'envoi, la fenêtre qui le porte ne se ferme pas (`useModalLock`).
export function ZoneForm({
  zone,
  onSuccess,
}: {
  zone?: Zone
  onSuccess: () => void
}) {
  const { form, onSubmit, isPending } = useZoneForm({ zone, onSuccess })
  useModalLock(isPending)
  const { isDirty } = form.formState
  // Une modification sans changement n'a rien à enregistrer.
  const isSubmitDisabled = isPending || (zone !== undefined && !isDirty)

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
        <RevealItem>
          <InputField
            control={form.control}
            name="name"
            label={ZONE.form.name}
            placeholder={ZONE.form.namePlaceholder}
            maxLength={ZONE_NAME_MAX_LENGTH}
            autoComplete="off"
            required
            {...LUX_FIELD}
          />
        </RevealItem>

        <RevealItem>
          <TextareaField
            control={form.control}
            name="description"
            label={ZONE.form.description}
            placeholder={ZONE.form.descriptionPlaceholder}
            maxLength={ZONE_DESCRIPTION_MAX_LENGTH}
            rows={3}
            {...LUX_TEXTAREA}
            className={`${LUX_TEXTAREA.className} min-h-20`}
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
            ? ZONE.button.saving
            : zone
              ? ZONE.button.submitUpdate
              : ZONE.button.submitCreate}
        </Button>
      </div>
    </form>
  )
}
