"use client"

import { ArrowLeftRightIcon, KeyIcon, TagIcon } from "lucide-react"
import { useWatch } from "react-hook-form"

import {
  BO_CHOICE_MODE,
  BO_PRICE,
  BO_SWITCH,
} from "@/components/shared/Inputs/bo-field"
import { ChoiceCardsField } from "@/components/shared/Inputs/choice-cards-field"
import { NumberField } from "@/components/shared/Inputs/number-field"
import { SwitchField } from "@/components/shared/Inputs/switch-field"
import { PROPERTY } from "@/constants/property"
import {
  hasRentalPrice,
  hasSellingPrice,
  PROPERTY_COMMERCIAL_MODES,
  PROPERTY_PRICE_MAX,
} from "@/features/properties/dto/schema"
import { cn } from "@/lib/utils"

import type { PropertyStepProps } from "../../../types/property-step"
import { StepDivider, StepSectionTitle } from "./step-parts"

const MODE_ICONS = {
  rental: KeyIcon,
  sale: TagIcon,
  both: ArrowLeftRightIcon,
}

const MODE_OPTIONS = PROPERTY_COMMERCIAL_MODES.map((value) => {
  const Icon = MODE_ICONS[value]
  return {
    value,
    ...PROPERTY.form.commercialModes[value],
    icon: <Icon className="size-4" />,
  }
})

// Le prix d'un mode qui ne le concerne pas est grisé (même opacité que « Précédent » à l'étape 1) :
// le libellé et l'aide s'estompent avec le champ.
const DIMMED = "opacity-45"

// Les réglages d'un champ de prix : `enabled` faux, il est grisé, sans astérisque, et montre 0, ce
// qui sera enregistré (la saisie reste en mémoire pour quand il se déverrouille).
function priceProps(enabled: boolean) {
  return {
    ...BO_PRICE,
    min: enabled ? 1 : 0,
    max: PROPERTY_PRICE_MAX,
    format: { maximumFractionDigits: 0 } satisfies Intl.NumberFormatOptions,
    prefix: PROPERTY.form.currency,
    hint: PROPERTY.form.priceHint,
    steppers: true,
    required: enabled,
    disabled: !enabled,
    disabledValue: 0,
    labelClassName: cn(BO_PRICE.labelClassName, !enabled && DIMMED),
    hintClassName: cn(BO_PRICE.hintClassName, !enabled && DIMMED),
  }
}

// L'étape 3, « Commercialisation » (maquette `gnets`) : le mode (location, vente, ou les deux), les
// prix, puis la mise en ligne. Le mode décide des prix : « Vente » grise le prix de location,
// « Location » grise le prix de vente, « Location et vente » déverrouille les deux. Un prix grisé
// n'est pas demandé et part à 0 à l'enregistrement. La mise en ligne a deux interrupteurs
// indépendants : « Mise en ligne » (visible dans le catalogue) et « Bien disponible » (désactivé, le
// bien reste visible mais ne peut être ni acheté ni loué) ; rien n'y est grisé.
export function PropertyStepCommercial({ control }: PropertyStepProps) {
  const mode = useWatch({ control, name: "commercialMode" })

  return (
    <div className="flex flex-col gap-4.5">
      <StepSectionTitle>{PROPERTY.form.commercialModeTitle}</StepSectionTitle>

      {/* Le titre de la section nomme déjà le groupe : le libellé du champ n'est que pour le lecteur
          d'écran. */}
      <ChoiceCardsField
        control={control}
        name="commercialMode"
        label={PROPERTY.form.commercialMode}
        options={MODE_OPTIONS}
        {...BO_CHOICE_MODE}
        labelClassName="sr-only"
      />

      <StepDivider />
      <StepSectionTitle>{PROPERTY.form.pricesTitle}</StepSectionTitle>

      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          control={control}
          name="rentalPrice"
          label={PROPERTY.form.rentalPrice}
          {...priceProps(hasRentalPrice(mode))}
        />
        <NumberField
          control={control}
          name="sellingPrice"
          label={PROPERTY.form.sellingPrice}
          {...priceProps(hasSellingPrice(mode))}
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
