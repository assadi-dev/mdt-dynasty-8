"use client"

import { PackageIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useId } from "react"
import { Controller, useWatch, type Control } from "react-hook-form"

import {
  BO_CHOICE,
  BO_COMBOBOX,
  BO_FIELD,
  BO_SWITCH,
} from "@/components/shared/Inputs/bo-field"
import { ChoiceCardsField } from "@/components/shared/Inputs/choice-cards-field"
import { ComboboxField } from "@/components/shared/Inputs/combobox-field"
import { FieldError } from "@/components/shared/Inputs/field-error"
import { InputField } from "@/components/shared/Inputs/input-field"
import { NumberInput } from "@/components/shared/Inputs/number-input"
import { SwitchField } from "@/components/shared/Inputs/switch-field"
import { Button } from "@/components/ui/button"
import { PROPERTY } from "@/constants/property"
import {
  PROPERTY_NAME_MAX_LENGTH,
  PROPERTY_CHEST_CAPACITY_MAX,
  PROPERTY_CHEST_TYPES,
  PROPERTY_TAGLINE_MAX_LENGTH,
  type CreatePropertyDto,
} from "@/features/properties/dto/schema"
import { EASE_OUT } from "@/lib/animation"

import type { PropertyStepProps } from "../../../types/property-step"
import { PropertyDescriptionEditor } from "./property-description-editor"
import { StepDivider, StepSectionTitle } from "./step-parts"

const CHEST_OPTIONS = PROPERTY_CHEST_TYPES.map((value) => ({
  value,
  ...PROPERTY.form.chestOptions[value],
}))

// La bande or sous les cartes du coffre : elle n'existe que pour « Avec coffre » (rien n'est
// réservé sinon) et se déplie avec la sélection. Le libellé, à gauche, nomme le champ de droite.
function CapacityStrip({ control }: { control: Control<CreatePropertyDto> }) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.28, ease: EASE_OUT }}
      // Le halo de focus du champ dépasse : il garde sa place malgré le `overflow-hidden`.
      className="-m-1 overflow-hidden p-1"
    >
      <Controller
        control={control}
        name="chestCapacity"
        render={({ field, fieldState }) => {
          const message = fieldState.error?.message
          return (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3 rounded-[10px] bg-lux-gold/16 px-3.5 py-2.5">
                <PackageIcon
                  aria-hidden="true"
                  className="size-[15px] shrink-0 text-lux-gold"
                />
                <label
                  htmlFor={id}
                  className="flex-1 text-[12.5px] font-medium text-lux-cream"
                >
                  {PROPERTY.form.chestCapacity}
                </label>
                <div className="w-[110px] shrink-0">
                  <NumberInput
                    id={id}
                    name={field.name}
                    value={field.value ?? null}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    min={1}
                    max={PROPERTY_CHEST_CAPACITY_MAX}
                    format={{ maximumFractionDigits: 0 }}
                    suffix={PROPERTY.form.chestCapacityUnit}
                    invalid={!!message}
                    aria-describedby={message ? errorId : undefined}
                    className="h-[34px] rounded-lg border-lux-gold bg-lux-ink px-2.5 focus-within:border-lux-gold focus-within:shadow-lux-focus focus-within:ring-0 data-[invalid]:border-lux-alert-soft data-[invalid]:ring-0"
                    inputClassName="text-[13px] font-medium text-lux-cream"
                    suffixClassName="text-xs text-lux-muted"
                  />
                </div>
              </div>
              <FieldError
                id={errorId}
                message={message}
                className={BO_FIELD.errorClassName}
              />
            </div>
          )
        }}
      />
    </motion.div>
  )
}

// L'étape 1, « Le bien » (maquette `hGZ7c`) : l'identité (nom, type de propriété, catégorie,
// accroche et son compteur), les caractéristiques (meublé, coffre de stockage et sa capacité) et la description,
// rédigée en ligne. Les champs obligatoires portent l'astérisque or ; leurs erreurs s'affichent
// sous eux quand « Continuer » valide l'étape. Le type de propriété est facultatif, la catégorie obligatoire.
export function PropertyStepProperty({
  control,
  typeOptions,
  categoryOptions,
  isOptionsPending,
  isOptionsError,
  onRetryOptions,
}: PropertyStepProps) {
  const tagline = useWatch({ control, name: "tagline" }) ?? ""
  const chestType = useWatch({ control, name: "chestType" })

  return (
    <div className="flex flex-col gap-4.5">
      <StepSectionTitle>{PROPERTY.form.identityTitle}</StepSectionTitle>

      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          control={control}
          name="name"
          label={PROPERTY.form.name}
          required
          maxLength={PROPERTY_NAME_MAX_LENGTH}
          autoComplete="off"
          {...BO_FIELD}
        />
        {/* Le type et la catégorie sont des combobox : on tape pour filtrer la liste. Le type est facultatif (sans
            astérisque) : une croix efface le choix. */}
        <ComboboxField
          control={control}
          name="typeId"
          label={PROPERTY.form.type}
          placeholder={PROPERTY.form.typePlaceholder}
          emptyText={PROPERTY.form.optionsEmpty}
          options={typeOptions}
          disabled={isOptionsPending}
          clearable
          {...BO_COMBOBOX}
        />
        {/* Obligatoire (astérisque or) : tout bien a une catégorie. Grisée tant que la liste charge et quand elle est
            vide : il n'y a rien à choisir. */}
        <ComboboxField
          control={control}
          name="categoryId"
          label={PROPERTY.form.category}
          placeholder={PROPERTY.form.categoryPlaceholder}
          emptyText={PROPERTY.form.optionsEmpty}
          options={categoryOptions}
          disabled={isOptionsPending || categoryOptions.length === 0}
          required
          {...BO_COMBOBOX}
        />
      </div>

      {isOptionsError ? (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-[10px] border border-lux-alert-strong/40 bg-lux-alert-strong/12 px-3.5 py-2.5 text-xs text-lux-alert-soft sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{PROPERTY.form.optionsError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetryOptions}
          >
            {PROPERTY.form.optionsRetry}
          </Button>
        </div>
      ) : null}

      <InputField
        control={control}
        name="tagline"
        label={PROPERTY.form.tagline}
        required
        maxLength={PROPERTY_TAGLINE_MAX_LENGTH}
        autoComplete="off"
        labelAddon={
          <span className="text-[11px] leading-[13px] font-medium text-lux-muted">
            {tagline.length} / {PROPERTY_TAGLINE_MAX_LENGTH}
          </span>
        }
        hint={`${PROPERTY.form.taglineHint} · ${PROPERTY_TAGLINE_MAX_LENGTH} ${PROPERTY.form.charactersMax}`}
        {...BO_FIELD}
      />

      <StepDivider />
      <StepSectionTitle>{PROPERTY.form.featuresTitle}</StepSectionTitle>

      <SwitchField
        control={control}
        name="isFurnished"
        label={PROPERTY.form.furnished}
        hint={PROPERTY.form.furnishedHint}
        {...BO_SWITCH}
      />

      <div className="flex flex-col gap-2.5">
        <ChoiceCardsField
          control={control}
          name="chestType"
          label={PROPERTY.form.chest}
          options={CHEST_OPTIONS}
          {...BO_CHOICE}
        />
        <AnimatePresence initial={false}>
          {chestType === "chest" ? (
            <CapacityStrip key="capacity" control={control} />
          ) : null}
        </AnimatePresence>
      </div>

      <StepDivider />
      <StepSectionTitle>{PROPERTY.form.descriptionTitle}</StepSectionTitle>

      <PropertyDescriptionEditor control={control} />
    </div>
  )
}
