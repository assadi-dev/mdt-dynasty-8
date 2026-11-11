"use client"

import { CheckIcon, KeyIcon, TagIcon } from "lucide-react"
import { useWatch } from "react-hook-form"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { ChoiceCardsField } from "@/components/shared/Inputs/choice-cards-field"
import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD, LUX_SELECT } from "@/components/shared/Inputs/lux-field"
import { SelectField } from "@/components/shared/Inputs/select-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { MARGIN } from "@/constants/margin"
import {
  TRANSACTION_COMMERCIAL_MODES,
  TRANSACTION_OPERATORS,
  TRANSACTION_TYPE_NAME_MAX_LENGTH,
  type TransactionType,
} from "@/features/transaction-types/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"
import { cn } from "@/lib/utils"

import { useIsMobile } from "../../hooks/use-is-mobile"
import { useMarginForm } from "../../hooks/use-margin-form"
import { useZoneOptions } from "../../hooks/use-zone-options"
import { OPERATOR_SIGN } from "../../services/charges.utils"
import { AdjustmentPreview } from "../adjustment-preview"
import { OPERATOR_TONES } from "../charge-tone"
import { OperatorSegmentedField } from "./operator-segmented-field"
import { PercentField } from "./percent-field"

// Dès `sm`, la fenêtre est resserrée pour tenir dans un écran de bureau court (champs de 36 px au lieu de 44,
// cartes et espaces réduits) ; la feuille du bas mobile garde ses cibles tactiles.
const CHOICE_CARD =
  "border-lux-cream/12 bg-lux-surface-1 text-lux-cream hover:bg-lux-surface-3 has-[[data-checked]]:border-lux-gold/50 has-[[data-checked]]:bg-lux-gold/12 has-[:focus-visible]:shadow-lux-focus sm:gap-0.5 sm:px-3 sm:py-2"
const COMPACT_FIELD = {
  ...LUX_FIELD,
  className: cn(LUX_FIELD.className, "sm:h-9 sm:text-[13px]"),
}
const COMPACT_SELECT = {
  ...LUX_SELECT,
  triggerClassName: cn(
    LUX_SELECT.triggerClassName,
    "sm:text-[13px] sm:data-[size=default]:h-9"
  ),
}

// Location ou vente, en cartes (mêmes icônes que le mode de commercialisation d'un bien) : le choix dit
// quel prix du bien la marge ajuste.
const COMMERCIAL_MODE_OPTIONS = TRANSACTION_COMMERCIAL_MODES.map((mode) => {
  const Icon = mode === "rental" ? KeyIcon : TagIcon
  return {
    value: mode,
    label: MARGIN.commercialMode[mode],
    description:
      mode === "rental" ? MARGIN.form.rentalHint : MARGIN.form.saleHint,
    icon: <Icon className="size-4 text-lux-gold-soft" />,
  }
})

// Les deux sens, en cartes : l'icône et sa couleur disent le sens avant le mot (le mot et la phrase
// l'écrivent aussi).
const OPERATOR_OPTIONS = TRANSACTION_OPERATORS.map((operator) => {
  const tone = OPERATOR_TONES[operator]
  return {
    value: operator,
    label: MARGIN.operator[operator],
    description:
      operator === "increase"
        ? MARGIN.form.increaseHint
        : MARGIN.form.decreaseHint,
    icon: <tone.icon className={cn("size-4", tone.text)} />,
  }
})

// Formulaire d'ajout (sans `margin`) ou de modification d'une marge (maquette `o9VV7`) : le nom, la
// commercialisation (location ou vente, aucune cochée à l'ajout), le sens (deux cartes, aucune cochée à l'ajout : il ne se devine pas), le pourcentage (champ et curseur
// qui règlent la même valeur) et l'aperçu en direct. Le secteur (facultatif, entre le nom et la commercialisation) n'est
// proposé qu'avec le droit de lire les secteurs. Les champs entrent en cascade à l'ouverture de la
// fenêtre. Un seul bouton : la croix de la fenêtre la ferme. Pendant l'envoi, la fenêtre qui le porte
// ne se ferme pas (`useModalLock`).
export function MarginForm({
  margin,
  onSuccess,
}: {
  margin?: TransactionType
  onSuccess: () => void
}) {
  const zones = useZoneOptions()
  // Sans le droit de lire les secteurs, ou si leur liste ne charge pas, le champ n'existe pas et la marge garde le sien.
  const showZone = !zones.isForbidden && !zones.isError
  const { form, onSubmit, isPending } = useMarginForm({
    margin,
    onSuccess,
    includeZone: showZone,
  })
  useModalLock(isPending)
  // Le secteur de la marge reste un choix même si la liste (100 secteurs au plus) ne le contient pas.
  const zone = margin?.zone
  const zoneOptions =
    zone && !zones.options.some((option) => option.value === zone.id)
      ? [...zones.options, { value: zone.id, label: zone.name }]
      : zones.options
  // Sous `sm` (feuille du bas), le sens se choisit par un contrôle segmenté plutôt que par deux grandes
  // cartes.
  const isMobile = useIsMobile()
  const { isDirty } = form.formState
  // Une modification sans changement n'a rien à enregistrer.
  const isSubmitDisabled = isPending || (margin !== undefined && !isDirty)
  const [value, operator] = useWatch({
    control: form.control,
    name: ["value", "operator"],
  })

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-5 sm:gap-4"
    >
      <Reveal
        className="flex flex-col gap-5 sm:gap-3.5"
        stagger={0.05}
        from={{ y: 10 }}
      >
        <RevealItem>
          <InputField
            control={form.control}
            name="name"
            label={MARGIN.form.name}
            placeholder={MARGIN.form.namePlaceholder}
            maxLength={TRANSACTION_TYPE_NAME_MAX_LENGTH}
            autoComplete="off"
            required
            {...COMPACT_FIELD}
          />
        </RevealItem>

        {showZone ? (
          <RevealItem>
            <SelectField
              control={form.control}
              name="zoneId"
              label={MARGIN.form.zone}
              placeholder={
                zones.isPending
                  ? MARGIN.form.zoneLoading
                  : MARGIN.form.zonePlaceholder
              }
              emptyLabel={MARGIN.form.zoneEmpty}
              options={zoneOptions}
              disabled={zones.isPending}
              {...COMPACT_SELECT}
            />
          </RevealItem>
        ) : zones.isError && !zones.isForbidden ? (
          <RevealItem>
            <p role="status" className="text-xs text-lux-muted">
              {MARGIN.form.zoneLoadError}
            </p>
          </RevealItem>
        ) : null}

        <RevealItem>
          <ChoiceCardsField
            control={form.control}
            name="commercialMode"
            label={MARGIN.form.commercialMode}
            columns={2}
            options={COMMERCIAL_MODE_OPTIONS}
            required
            labelClassName={LUX_FIELD.labelClassName}
            errorClassName={LUX_FIELD.errorClassName}
            cardClassName={CHOICE_CARD}
            titleClassName="text-lux-cream"
            descriptionClassName="text-lux-text-dim sm:text-xs"
            indicatorClassName="border-lux-cream/30 group-has-[[data-checked]]/card:border-lux-gold"
            indicatorDotClassName="bg-lux-gold group-has-[[data-checked]]/card:scale-100"
          />
        </RevealItem>

        <RevealItem>
          {isMobile ? (
            <OperatorSegmentedField
              control={form.control}
              name="operator"
              label={MARGIN.form.operator}
              required
            />
          ) : (
            <ChoiceCardsField
              control={form.control}
              name="operator"
              label={MARGIN.form.operator}
              columns={2}
              options={OPERATOR_OPTIONS}
              required
              labelClassName={LUX_FIELD.labelClassName}
              errorClassName={LUX_FIELD.errorClassName}
              cardClassName={CHOICE_CARD}
              titleClassName="text-lux-cream"
              descriptionClassName="text-lux-text-dim sm:text-xs"
              indicatorClassName="border-lux-cream/30 group-has-[[data-checked]]/card:border-lux-gold"
              indicatorDotClassName="bg-lux-gold group-has-[[data-checked]]/card:scale-100"
            />
          )}
        </RevealItem>

        <RevealItem>
          <PercentField
            control={form.control}
            name="value"
            label={MARGIN.form.value}
            unit={MARGIN.form.valueUnit}
            sign={operator ? OPERATOR_SIGN[operator] : undefined}
            signClassName={operator ? OPERATOR_TONES[operator].text : undefined}
            required
          />
        </RevealItem>

        <RevealItem>
          <AdjustmentPreview value={value} operator={operator} />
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
            ? MARGIN.button.saving
            : margin
              ? MARGIN.button.submitUpdate
              : MARGIN.button.submitCreate}
        </Button>
      </div>
    </form>
  )
}
