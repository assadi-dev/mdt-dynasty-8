"use client"

import { useRef, useState, type FormEvent, type ReactNode } from "react"
import type { FieldErrors, FieldPath } from "react-hook-form"

import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { StepTransition } from "@/components/shared/Motion/step-transition"
import { SaveButton } from "@/components/shared/SaveButton/save-button"
import { PROPERTY } from "@/constants/property"
import type {
  CreateProperty,
  CreatePropertyDto,
  Property,
} from "@/features/properties/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { toast } from "@/lib/toaster"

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

// « Enregistrer » du haut de la page (en modification) : un bouton tonal, pas plein, la page n'a qu'un bouton or plein
// (« Continuer » / « Enregistrer » de la barre d'action).
const SAVE_BUTTON_CLASS =
  "h-9 gap-2 rounded-[10px] border-lux-gold/40 bg-lux-gold/12 px-4 text-[13px] font-semibold text-lux-gold hover:bg-lux-gold/20 hover:text-lux-gold dark:border-lux-gold/40 dark:bg-lux-gold/12 dark:hover:bg-lux-gold/20"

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
//
// En modification, une rangée en tête de page porte « Enregistrer » (`SaveButton`) à droite, précédé des actions de la page
// (`toolbar`, p. ex. « Supprimer »). Il enregistre depuis n'importe quelle étape : il valide tout, ramène à la première
// étape en erreur (et le dit par un toast) ou, sinon, affiche son loader 1,5 s puis envoie, comme l'enregistrement final —
// mais **sans rediriger** : on reste sur la page, et le formulaire repart du bien enregistré. Il n'existe qu'en modification,
// comme « Supprimer » : l'ajout n'a pas de bien à mettre à jour.
export function PropertyForm({
  property,
  toolbar,
  onSuccess,
  onStepChange,
}: {
  property?: Property
  // Les actions de la page à côté de « Enregistrer » ; en modification seulement.
  toolbar?: ReactNode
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

  // `stay` : on reste sur la page après la réussite (« Enregistrer » du haut), au lieu d'appeler `onSuccess`.
  const persist = (values: CreateProperty, stay = false) => {
    // Des photos à envoyer (toutes, pour un ajout ; les nouvelles, pour une modification) : elles partent
    // puis le bien s'enregistre, une fenêtre sans fermeture le dit pendant l'attente. Sans photo à envoyer,
    // l'enregistrement est instantané.
    if (hasLocalPhotos(values.photos)) {
      open({
        components: <SavingPropertyModal isEditing={property !== undefined} />,
        role: "alertdialog",
        disablePointerDismissal: true,
      })
    }
    return save(values, { stay })
  }

  // Refusé : on retourne à la première étape en erreur, puis on signale le refus (un
  // déplacement remet le compte à zéro, le signal vient donc après).
  const onInvalid = (errors: FieldErrors<CreatePropertyDto>) => {
    const index = firstStepWithError(errors)
    if (index !== -1) steps.goTo(index)
    steps.signalBlocked()
  }

  // L'enregistrement final : à la réussite, la page décide (`onSuccess`, retour à la liste).
  const submit = form.handleSubmit((values) => persist(values), onInvalid)
  // « Enregistrer » du haut : même enregistrement, mais sans quitter la page.
  const saveInPlace = form.handleSubmit(
    (values) => persist(values, true),
    onInvalid
  )

  // « Enregistrer » du haut : l'attente de 1,5 s est celle du bouton. Pendant ce temps, les boutons de la barre d'action
  // sont inactifs (`locked`, sans changer de libellé) : pas de second enregistrement.
  const [isSaveWaiting, setSaveWaiting] = useState(false)

  // Valide les quatre étapes avant l'attente : une saisie incomplète ramène à son étape sans faire patienter.
  async function validateBeforeSave() {
    if (await form.trigger()) return true
    const index = PROPERTY_STEPS.findIndex((step) =>
      step.fields.some(
        (field) =>
          form.getFieldState(field as FieldPath<CreatePropertyDto>).error
      )
    )
    if (index !== -1) steps.goTo(index)
    steps.signalBlocked()
    toast.error({
      title: PROPERTY.saveBlocked.title,
      description: PROPERTY.saveBlocked.description,
    })
    return false
  }

  // Entrée dans un champ : avant la dernière étape, c'est « Continuer », pas un envoi.
  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (steps.isLast) void submit()
    else void steps.next()
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <Reveal className="flex flex-col gap-5">
        {property ? (
          <RevealItem className="flex flex-wrap items-center justify-end gap-2.5">
            {toolbar}
            <SaveButton
              validate={validateBeforeSave}
              onSave={() => saveInPlace()}
              onWaitingChange={setSaveWaiting}
              isPending={isPending}
              variant="outline"
              className={SAVE_BUTTON_CLASS}
            />
          </RevealItem>
        ) : null}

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
              locked={isSaveWaiting}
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
