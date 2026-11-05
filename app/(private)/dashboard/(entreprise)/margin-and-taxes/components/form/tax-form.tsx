"use client"

import { CheckIcon } from "lucide-react"
import { useWatch } from "react-hook-form"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { InputField } from "@/components/shared/Inputs/input-field"
import {
  LUX_FIELD,
  LUX_SELECT,
  LUX_TEXTAREA,
} from "@/components/shared/Inputs/lux-field"
import { SelectField } from "@/components/shared/Inputs/select-field"
import { TextareaField } from "@/components/shared/Inputs/textarea-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { TAX } from "@/constants/tax"
import {
  TAX_DESCRIPTION_MAX_LENGTH,
  TAX_FIXED_MAX,
  TAX_NAME_MAX_LENGTH,
  TAX_TYPES,
  type Tax,
} from "@/features/taxes/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { useTaxForm } from "../../hooks/use-tax-form"
import { AdjustmentPreview } from "../adjustment-preview"
import { AmountField } from "./amount-field"
import { PercentField } from "./percent-field"

// Les choix de la liste « Type », dans l'ordre : Fixe, puis Pourcentage.
const TYPE_OPTIONS = TAX_TYPES.map((type) => ({
  value: type,
  label: TAX.type[type],
}))

// Formulaire d'ajout (sans `tax`) ou de modification d'une taxe : le nom, le type, la valeur, la description
// facultative et l'aperçu en direct. Le champ de la valeur suit le type : « Pourcentage » donne un taux (champ et
// curseur qui règlent la même valeur), « Fixe » un montant en dollars ajouté tel quel au prix. Une taxe s'ajoute
// toujours au prix : l'aperçu n'a pas de sens à choisir. Les champs entrent en cascade à l'ouverture
// de la fenêtre. Un seul bouton : la croix de la fenêtre la ferme. Pendant l'envoi, la fenêtre qui le
// porte ne se ferme pas (`useModalLock`).
export function TaxForm({
  tax,
  onSuccess,
}: {
  tax?: Tax
  onSuccess: () => void
}) {
  const { form, onSubmit, isPending } = useTaxForm({ tax, onSuccess })
  useModalLock(isPending)
  const { isDirty } = form.formState
  // Une modification sans changement n'a rien à enregistrer.
  const isSubmitDisabled = isPending || (tax !== undefined && !isDirty)
  const value = useWatch({ control: form.control, name: "value" })
  const type = useWatch({ control: form.control, name: "type" })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
        <RevealItem>
          <InputField
            control={form.control}
            name="name"
            label={TAX.form.name}
            placeholder={TAX.form.namePlaceholder}
            maxLength={TAX_NAME_MAX_LENGTH}
            autoComplete="off"
            required
            {...LUX_FIELD}
          />
        </RevealItem>

        <RevealItem>
          <SelectField
            control={form.control}
            name="type"
            label={TAX.form.type}
            placeholder={TAX.form.typePlaceholder}
            options={TYPE_OPTIONS}
            required
            {...LUX_SELECT}
          />
        </RevealItem>

        <RevealItem>
          {type === "fixed" ? (
            <AmountField
              control={form.control}
              name="value"
              label={TAX.form.amount}
              unit={TAX.form.amountUnit}
              max={TAX_FIXED_MAX}
              required
            />
          ) : (
            <PercentField
              control={form.control}
              name="value"
              label={TAX.form.value}
              unit={TAX.form.valueUnit}
              sign="+"
              signClassName="text-lux-gold"
              required
            />
          )}
        </RevealItem>

        <RevealItem>
          <TextareaField
            control={form.control}
            name="description"
            label={TAX.form.description}
            placeholder={TAX.form.descriptionPlaceholder}
            maxLength={TAX_DESCRIPTION_MAX_LENGTH}
            rows={3}
            {...LUX_TEXTAREA}
            className={`${LUX_TEXTAREA.className} min-h-20`}
          />
        </RevealItem>

        <RevealItem>
          <AdjustmentPreview
            value={value}
            operator="increase"
            type={type === "fixed" ? "fixed" : "percent"}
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
            ? TAX.button.saving
            : tax
              ? TAX.button.submitUpdate
              : TAX.button.submitCreate}
        </Button>
      </div>
    </form>
  )
}
