"use client"

import { BO_PRICE, BO_SWITCH } from "@/components/shared/Inputs/bo-field"
import { NumberField } from "@/components/shared/Inputs/number-field"
import { SwitchField } from "@/components/shared/Inputs/switch-field"
import { PROPERTY } from "@/constants/property"
import { PROPERTY_PRICE_MAX } from "@/features/properties/dto/schema"

import type { PropertyStepProps } from "../../../types/property-step"
import { StepDivider, StepSectionTitle } from "./step-parts"

const PRICE_PROPS = {
  min: 1,
  max: PROPERTY_PRICE_MAX,
  format: { maximumFractionDigits: 0 } satisfies Intl.NumberFormatOptions,
  prefix: PROPERTY.form.currency,
  hint: PROPERTY.form.priceHint,
  steppers: true,
  required: true,
  ...BO_PRICE,
}

// L'étape 3, « Commercialisation » (maquette `gnets`, modifiée le 18/10/2026) : le prix de location
// et le prix de vente, toujours les deux et obligatoires (plus de mode de commercialisation), puis la
// mise en ligne, deux comportements distincts, chacun son interrupteur : « Mise en ligne » (visible
// dans le catalogue) et « Bien disponible » (désactivé, le bien reste visible mais ne peut être ni
// acheté ni loué). Les deux interrupteurs sont indépendants : rien n'est grisé quand l'autre est coupé.
export function PropertyStepCommercial({ control }: PropertyStepProps) {
  return (
    <div className="flex flex-col gap-4.5">
      <StepSectionTitle>{PROPERTY.form.pricesTitle}</StepSectionTitle>

      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          control={control}
          name="rentalPrice"
          label={PROPERTY.form.rentalPrice}
          {...PRICE_PROPS}
        />
        <NumberField
          control={control}
          name="sellingPrice"
          label={PROPERTY.form.sellingPrice}
          {...PRICE_PROPS}
        />
      </div>

      <StepDivider />
      <StepSectionTitle>{PROPERTY.form.onlineTitle}</StepSectionTitle>

      <div className="flex flex-col gap-3">
        <SwitchField
          control={control}
          name="isOnline"
          label={PROPERTY.form.online}
          hint={PROPERTY.form.onlineHint}
          {...BO_SWITCH}
        />
        <SwitchField
          control={control}
          name="isAvailable"
          label={PROPERTY.form.availability}
          hint={PROPERTY.form.availabilityHint}
          {...BO_SWITCH}
        />
      </div>
    </div>
  )
}
