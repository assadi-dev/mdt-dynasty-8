"use client"

import { useRef, type FormEvent } from "react"
import type { FieldErrors, FieldPath } from "react-hook-form"

import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { StepTransition } from "@/components/shared/Motion/step-transition"
import type {
  CreatePropertyDto,
  Property,
} from "@/features/properties/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { usePropertyCompletion } from "../../hooks/use-property-completion"
import { usePropertyForm } from "../../hooks/use-property-form"
import { usePropertyOptions } from "../../hooks/use-property-options"
import { usePropertySteps } from "../../hooks/use-property-steps"
import { toStepSubtitle } from "../../services/properties.utils"
import { LAST_PROPERTY_STEP, PROPERTY_STEPS } from "../../types/property-step"
import { SavingPropertyModal } from "../modal/saving-property-modal"
import { PropertyActionBar } from "./property-action-bar"
import { PropertyPreview } from "./property-preview"
import { PropertyStepper } from "./property-stepper"
import { PropertyStepPanel } from "./steps/property-step-panel"

// Le halo de focus des champs dépasse de 3 px : le conteneur animé des étapes lui laisse la place.
const STEP_INSET = 6

// L'étape en erreur la plus proche du début : l'enregistrement final y ramène.
function firstStepWithError(errors: FieldErrors<CreatePropertyDto>) {
  return PROPERTY_STEPS.findIndex((step) =>
    step.fields.some((field) => field in errors)
  )
}

// Formulaire d'ajout (sans `property`) ou de modification d'un bien, en quatre étapes (maquette
// « BO Ajouter un bien V4 ») : un stepper, la carte de l'étape courante à gauche, l'aperçu de la
// fiche et la liste « Avant publication » à droite, la barre d'action en bas. Un seul formulaire
// (React Hook Form) porte les quatre étapes ; chacune ne montre que ses champs.
//
// Il ne sait pas où il est affiché : la page de l'éditeur lui dit ce que « réussi » fait
// (`onSuccess`) et suit l'étape pour le titre de la topbar (`onStepChange`).
// « Continuer » valide l'étape courante avant d'avancer ; l'enregistrement final valide tout et,
// s'il refuse, ramène à la première étape en erreur. Quand il y a des photos à envoyer, une fenêtre
// d'attente (`SavingPropertyModal`) reste ouverte jusqu'à la fin de l'envoi et de l'enregistrement.
export function PropertyForm({
  property,
  onSuccess,
  onStepChange,
}: {
  property?: Property
  onSuccess: () => void
  onStepChange?: (step: number) => void
}) {
  const { open, close } = useModalController()
  // La fenêtre d'attente se ferme à la fin de l'ajout, réussi ou non (en cas d'échec la saisie reste).
  const { form, save, isPending, hasLocalPhotos } = usePropertyForm({
    property,
    onSuccess,
    onSettled: close,
  })
  const options = usePropertyOptions()
  const completion = usePropertyCompletion(form.control)
  // La carte reçoit le focus à chaque changement d'étape : le lecteur d'écran annonce « Étape 2 sur
  // 4 », et la tabulation repart des champs de la nouvelle étape.
  const cardRef = useRef<HTMLElement>(null)

  const steps = usePropertySteps({
    // Une modification part d'un bien complet : toutes les étapes sont atteintes.
    initialReached: property ? LAST_PROPERTY_STEP : 0,
    validateStep: (index) =>
      form.trigger(
        [...PROPERTY_STEPS[index].fields] as FieldPath<CreatePropertyDto>[],
        {
          shouldFocus: true,
        }
      ),
    onStepChange: (index) => {
      onStepChange?.(index)
      cardRef.current?.focus({ preventScroll: true })
    },
  })

  // Refusé : on retourne à la première étape en erreur, puis on signale le refus (un
  // déplacement remet le compte à zéro, le signal vient donc après).
  const submit = form.handleSubmit(
    (values) => {
      // Des photos à envoyer (toutes, pour un ajout ; les nouvelles, pour une modification) : elles partent
      // puis le bien s'enregistre, une fenêtre sans fermeture le dit pendant l'attente. Sans photo à envoyer,
      // l'enregistrement est instantané.
      if (hasLocalPhotos(values.photos)) {
        open({
          components: (
            <SavingPropertyModal isEditing={property !== undefined} />
          ),
          role: "alertdialog",
          disablePointerDismissal: true,
        })
      }
      return save(values)
    },
    (errors) => {
      const index = firstStepWithError(errors)
      if (index !== -1) steps.goTo(index)
      steps.signalBlocked()
    }
  )

  // Entrée dans un champ : avant la dernière étape, c'est « Continuer », pas un envoi.
  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (steps.isLast) void submit()
    else void steps.next()
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <PropertyStepper
            current={steps.current}
            reached={steps.reached}
            onSelect={steps.goTo}
          />
        </RevealItem>

        <RevealItem className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_376px]">
          <section
            ref={cardRef}
            tabIndex={-1}
            aria-label={toStepSubtitle(steps.current)}
            className="rounded-[14px] border border-lux-cream/12 bg-lux-surface-1 p-5.5 outline-none"
          >
            <StepTransition
              stepKey={steps.current}
              direction={steps.direction}
              inset={STEP_INSET}
            >
              <PropertyStepPanel
                step={steps.current}
                control={form.control}
                typeOptions={options.typeOptions}
                categoryOptions={options.categoryOptions}
                isOptionsPending={options.isPending}
                isOptionsError={options.isError}
                onRetryOptions={options.refetch}
              />
            </StepTransition>
          </section>
          {/* La colonne de droite : l'aperçu, puis la barre d'action, **toujours en bas** de la colonne (elle prend la
              hauteur de la carte, `mt-auto` pousse la barre au pied). Sous `md`, l'aperçu est masqué (demande du
              18/10/2026) : le formulaire prend l'écran, et la barre reste seule sous la carte. */}
          <div className="flex flex-col gap-5">
            <PropertyPreview
              control={form.control}
              typeOptions={options.typeOptions}
              completion={completion}
              className="hidden md:flex"
            />
            <PropertyActionBar
              step={steps.current}
              isLast={steps.isLast}
              isEditing={property !== undefined}
              isPending={isPending}
              blockedCount={steps.blockedCount}
              onPrevious={steps.previous}
              onNext={() => void steps.next()}
              className="mt-auto"
            />
          </div>
        </RevealItem>
      </Reveal>
    </form>
  )
}
