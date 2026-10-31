"use client"

import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { StepTransition } from "@/components/shared/Motion/step-transition"
import { Button } from "@/components/ui/button"
import { SALE_LOCATION } from "@/constants/sale-location"
import { useModalLock } from "@/hooks/use-modal-lock"

import type { SaleLocationFormState } from "../../hooks/use-sale-location-form"
import { SALE_LOCATION_STEPS } from "../../types/sale-location-step"
import { SaleLocationStepper } from "./sale-location-stepper"
import { SaleLocationStepParties } from "./steps/sale-location-step-parties"
import { SaleLocationStepSummary } from "./steps/sale-location-step-summary"
import { SaleLocationStepTransaction } from "./steps/sale-location-step-transaction"

// Le formulaire d'ajout d'une location ou vente (maquette `DKaWZ`, `bZR8z`, `IJQ5o`), de ses trois étapes. Son
// état (`useSaleLocationForm`) est tenu par la fenêtre, qui écrit l'étape en cours dans son sous-titre. Il montre :
// la barre d'étapes, l'étape en cours (elle glisse du côté du déplacement, la hauteur suit), puis le pied.
// Pied : « Précédent » (contour, atténué à l'étape 1), un rappel au centre, et « Suivant » ou, à la dernière
// étape, « Enregistrer » — le seul bouton or de la fenêtre. « Suivant » ne valide que les champs de l'étape. La
// touche Entrée fait comme le bouton. Pendant l'envoi, la fenêtre qui le porte ne se ferme pas
// (`useModalLock`).
export function SaleLocationForm({ state }: { state: SaleLocationFormState }) {
  const T = SALE_LOCATION
  useModalLock(state.isPending)
  const { form, steps, options } = state
  const stepId = SALE_LOCATION_STEPS[steps.current].id

  return (
    <form
      onSubmit={state.onSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col gap-5"
    >
      <div className="shrink-0">
        <SaleLocationStepper
          current={steps.current}
          reached={steps.reached}
          onSelect={steps.goTo}
        />
      </div>

      {/* Le corps est la seule zone qui défile : la barre d'étapes et le pied restent en vue. Ses marges
          négatives et son remplissage laissent leur place au halo de focus des champs, que le défilement
          rognerait sinon. */}
      <div
        data-slot="sale-location-form-body"
        className="-mx-2 -my-2 min-h-0 flex-1 overflow-y-auto px-2 py-2"
      >
        {/* Le conteneur masque ce qui dépasse : `inset` laisse sa place au halo de focus des champs. */}
        <StepTransition stepKey={stepId} direction={steps.direction} inset={4}>
          {stepId === "parties" ? (
            <SaleLocationStepParties
              control={form.control}
              client={state.client}
              property={state.property}
              taxes={options.taxes}
              isTaxesPending={options.isTaxesPending}
              isTaxesError={options.isTaxesError}
              onSelectClient={state.selectClient}
              onSelectProperty={state.selectProperty}
            />
          ) : stepId === "transaction" ? (
            <SaleLocationStepTransaction
              control={form.control}
              hasProperty={state.property !== null}
              compatibleTypes={state.compatibleTypes}
              type={state.type}
              suggestedPrice={state.suggestedPrice}
              isEditingPrice={state.isEditingPrice}
              isTypesPending={options.isTypesPending}
              isTypesError={options.isTypesError}
              onSelectType={state.selectType}
              onEditPrice={state.startEditingPrice}
              onResetPrice={state.resetPrice}
            />
          ) : state.client &&
            state.property &&
            state.type &&
            state.breakdown ? (
            <SaleLocationStepSummary
              values={form.getValues()}
              client={state.client}
              property={state.property}
              type={state.type}
              taxes={state.checkedTaxes}
              breakdown={state.breakdown}
            />
          ) : null}
        </StepTransition>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-lux-cream/12 pt-4">
        <Button
          type="button"
          variant="outline"
          disabled={steps.isFirst || state.isPending}
          onClick={steps.previous}
          className="h-10 gap-2 rounded-md border-lux-cream/16 bg-transparent px-4 font-semibold text-lux-cream hover:bg-lux-cream/8 disabled:opacity-45"
        >
          <ArrowLeftIcon aria-hidden="true" />
          {T.button.previous}
        </Button>

        <p className="hidden text-center text-xs text-lux-muted sm:block">
          {steps.isLast ? T.form.summaryReminder : T.form.required}
        </p>

        <Button
          type="submit"
          disabled={state.isPending}
          className="h-10 gap-2 rounded-md px-5 font-semibold"
        >
          {steps.isLast ? (
            <>
              {state.isPending ? (
                <LoaderSpinner />
              ) : (
                <CheckIcon aria-hidden="true" />
              )}
              {state.isPending ? T.button.saving : T.button.submitCreate}
            </>
          ) : (
            <>
              {T.button.next}
              <ArrowRightIcon aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
