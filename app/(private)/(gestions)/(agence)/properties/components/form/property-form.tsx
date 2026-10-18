"use client"

import { Loader2Icon } from "lucide-react"

import { InputField } from "@/components/shared/Inputs/input-field"
import {
  LUX_FIELD,
  LUX_SELECT,
  LUX_SWITCH,
  LUX_TEXTAREA,
} from "@/components/shared/Inputs/lux-field"
import { SelectField } from "@/components/shared/Inputs/select-field"
import { SwitchField } from "@/components/shared/Inputs/switch-field"
import { TextareaField } from "@/components/shared/Inputs/textarea-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { PROPERTY } from "@/constants/property"
import {
  PROPERTY_ADDRESS_MAX_LENGTH,
  PROPERTY_DESCRIPTION_MAX_LENGTH,
  PROPERTY_NAME_MAX_LENGTH,
  PROPERTY_PRICE_MAX,
  type Property,
} from "@/features/properties/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { usePropertyForm } from "../../hooks/use-property-form"
import { usePropertyOptions } from "../../hooks/use-property-options"

// Le prix s'écrit en chiffres seulement ; la saisie est plafonnée au nombre de chiffres du maximum.
const PRICE_MAX_DIGITS = String(PROPERTY_PRICE_MAX).length
const digitsOnly = (value: string) => value.replace(/\D/g, "")

const LEGEND =
  "mb-4 text-xs font-semibold tracking-[0.14em] text-lux-muted uppercase"

// Formulaire d'ajout (sans `property`) ou de modification d'un bien. Il ne sait pas où il est
// affiché : la page de l'éditeur (`/properties/editor`) comme une fenêtre (`PropertyFormModal`) le
// portent, et décident de ce que « réussi » et « annuler » font (`onSuccess`, `onCancel`).
// Il charge lui-même les types et catégories de ses listes déroulantes. Les champs entrent en
// cascade à l'ouverture. Pendant l'envoi, la fenêtre qui le porte ne se ferme pas
// (`useModalLock`, sans effet hors fenêtre).
export function PropertyForm({
  property,
  onSuccess,
  onCancel,
}: {
  property?: Property
  onSuccess: () => void
  onCancel: () => void
}) {
  const { form, onSubmit, isPending } = usePropertyForm({ property, onSuccess })
  const options = usePropertyOptions()
  useModalLock(isPending)
  const { isDirty } = form.formState
  // Une modification sans changement n'a rien à enregistrer.
  const isSubmitDisabled = isPending || (property !== undefined && !isDirty)

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <Reveal className="flex flex-col gap-7" stagger={0.05} from={{ y: 10 }}>
        {options.isError ? (
          <RevealItem>
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-md border border-lux-alert-strong/40 bg-lux-alert-strong/12 px-3.5 py-3 text-sm text-lux-alert-soft sm:flex-row sm:items-center sm:justify-between"
            >
              <span>{PROPERTY.form.optionsError}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={options.refetch}
              >
                {PROPERTY.form.optionsRetry}
              </Button>
            </div>
          </RevealItem>
        ) : null}

        <RevealItem as="fieldset" className="flex min-w-0 flex-col gap-5">
          <legend className={LEGEND}>{PROPERTY.form.identityTitle}</legend>
          <InputField
            control={form.control}
            name="name"
            label={PROPERTY.form.name}
            placeholder={PROPERTY.form.namePlaceholder}
            maxLength={PROPERTY_NAME_MAX_LENGTH}
            autoComplete="off"
            {...LUX_FIELD}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              control={form.control}
              name="typeId"
              label={PROPERTY.form.type}
              placeholder={PROPERTY.form.typePlaceholder}
              options={options.typeOptions}
              disabled={options.isPending}
              {...LUX_SELECT}
            />
            <SelectField
              control={form.control}
              name="categoryId"
              label={PROPERTY.form.category}
              placeholder={PROPERTY.form.categoryPlaceholder}
              emptyLabel={PROPERTY.form.categoryNone}
              options={options.categoryOptions}
              disabled={options.isPending}
              {...LUX_SELECT}
            />
          </div>
          <InputField
            control={form.control}
            name="address"
            label={PROPERTY.form.address}
            placeholder={PROPERTY.form.addressPlaceholder}
            maxLength={PROPERTY_ADDRESS_MAX_LENGTH}
            autoComplete="off"
            {...LUX_FIELD}
          />
        </RevealItem>

        <RevealItem as="fieldset" className="flex min-w-0 flex-col gap-5">
          <legend className={LEGEND}>{PROPERTY.form.offerTitle}</legend>
          <TextareaField
            control={form.control}
            name="description"
            label={PROPERTY.form.description}
            maxLength={PROPERTY_DESCRIPTION_MAX_LENGTH}
            rows={5}
            {...LUX_TEXTAREA}
          />
          <InputField
            control={form.control}
            name="price"
            label={PROPERTY.form.price}
            placeholder={PROPERTY.form.pricePlaceholder}
            inputMode="numeric"
            maxLength={PRICE_MAX_DIGITS}
            autoComplete="off"
            transform={digitsOnly}
            {...LUX_FIELD}
          />
          <SwitchField
            control={form.control}
            name="isPublished"
            label={PROPERTY.form.isPublished}
            hint={PROPERTY.form.isPublishedHint}
            {...LUX_SWITCH}
          />
        </RevealItem>
      </Reveal>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isPending}
          className="h-10 rounded-md px-5"
        >
          {PROPERTY.button.cancel}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitDisabled}
          className="h-10 rounded-md px-5 font-semibold"
        >
          {isPending ? <Loader2Icon className="animate-spin" /> : null}
          {isPending
            ? PROPERTY.button.saving
            : property
              ? PROPERTY.button.save
              : PROPERTY.button.create}
        </Button>
      </div>
    </form>
  )
}
