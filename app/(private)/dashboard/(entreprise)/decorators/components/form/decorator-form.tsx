"use client"

import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { ServerErrorAlert } from "@/components/shared/Inputs/server-error-alert"
import { StepTransition } from "@/components/shared/Motion/step-transition"
import { FormStepper } from "@/components/shared/Stepper/form-stepper"
import { Button } from "@/components/ui/button"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"
import { useShakeOnError } from "@/hooks/use-shake-on-error"

import { useDecoratorForm } from "../../hooks/use-decorator-form"
import type { DecoratorAbilities } from "../../types/decorator"
import {
  DecoratorIdentityFields,
  DecoratorProfileFields,
} from "./decorator-form-fields"
import { DecoratorPhotoStep } from "./decorator-photo-step"
import { DecoratorWorksStep } from "./decorator-works-step"

// Marge du conteneur des étapes : le halo de focus des champs n'est pas rogné sur les bords.
const STEP_INSET = 4

// Formulaire « Ajouter un décorateur » (sans `decorator`) et « Modifier la fiche » (avec), maquette
// `decorateurs-formulaire.html`, en quatre étapes repérées par des pastilles sans libellé :
//  1. identité et contact : nom, prénom, téléphone, email ;
//  2. profil de décoration : expérience, temps de création moyen, type de décoration ;
//  3. photo, facultative : dépôt, recadrage 3:4 avec aperçu ;
//  4. réalisations, facultatives, avec `decorator:update-works` (sinon trois étapes) : dépôt et ordre des images.
// « Ajouter le décorateur » est sur la dernière étape et reste actif sans photo ni image.
// « Suivant » valide l'étape avant d'avancer ; « Retour » revient sans rien perdre. Pas d'« Annuler » : la
// croix de la fenêtre la ferme. En modification, le formulaire part de la fiche, toutes les pastilles mènent
// directement à leur étape et le dernier bouton est « Enregistrer ». Sans `decorator:update` les champs sont en
// lecture seule, sans `decorator:update-photo` l'étape Photo aussi (`abilities`, ignorés pour un ajout).
// Pendant l'envoi, la fenêtre ne se ferme pas (`useModalLock`). La fenêtre est à hauteur fixe : les étapes défilent
// si besoin, les boutons restent en bas.
export function DecoratorForm({
  decorator,
  abilities,
  onSuccess,
}: {
  decorator?: Decorator
  abilities: Pick<
    DecoratorAbilities,
    "canUpdate" | "canUpdatePhoto" | "canUpdateWorks"
  >
  onSuccess: () => void
}) {
  const {
    form,
    isEdit,
    steps,
    onSubmit,
    submit,
    photo,
    works,
    currentPhotoUrl,
    isPhotoRemoved,
    removeCurrentPhoto,
    keepCurrentPhoto,
    isPending,
    serverError,
  } = useDecoratorForm({
    decorator,
    withWorks: abilities.canUpdateWorks,
    onSuccess,
  })
  useModalLock(isPending)
  // Le formulaire se secoue à chaque refus du serveur, comme celui de connexion.
  const shake = useShakeOnError<HTMLFormElement>(serverError)

  const fieldsDisabled = isEdit && !abilities.canUpdate
  const photoDisabled = isEdit && !abilities.canUpdatePhoto

  const stepContent = [
    <DecoratorIdentityFields
      key="identity"
      control={form.control}
      disabled={fieldsDisabled}
    />,
    <DecoratorProfileFields
      key="profile"
      control={form.control}
      disabled={fieldsDisabled}
    />,
    <DecoratorPhotoStep
      key="photo"
      control={form.control}
      photo={photo}
      currentPhotoUrl={currentPhotoUrl}
      isPhotoRemoved={isPhotoRemoved}
      hasPhoto={decorator?.photoUrl != null}
      onRemoveCurrent={removeCurrentPhoto}
      onKeepCurrent={keepCurrentPhoto}
      disabled={photoDisabled}
    />,
    <DecoratorWorksStep key="works" works={works} />,
  ]

  return (
    <form
      ref={shake}
      onSubmit={onSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col gap-5"
    >
      <FormStepper
        label={DECORATOR.form.steps.label}
        names={DECORATOR.form.steps.names.slice(0, steps.count)}
        current={steps.current}
        reached={steps.reached}
        onSelect={steps.goTo}
      />

      {/* La marge compense celle de `StepTransition` : le halo de focus n'est pas rogné par le défilement. */}
      <div className="-m-1 min-h-0 flex-1 overflow-y-auto p-1">
        <StepTransition
          stepKey={steps.current}
          direction={steps.direction}
          inset={STEP_INSET}
        >
          {stepContent[steps.current]}
        </StepTransition>
      </div>

      <ServerErrorAlert message={serverError} placement="below" />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {/* Pas d'« Annuler » : la croix de la fenêtre la ferme. « Retour » à partir de la 2e étape. */}
        {!steps.isFirst ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => steps.goTo(steps.current - 1)}
            disabled={isPending}
            className="h-10 rounded-md px-5"
          >
            <ArrowLeftIcon />
            {DECORATOR.button.back}
          </Button>
        ) : null}
        {/* Deux boutons distincts (`key`), tous deux `button` : React ne réutilise pas l'élément de
            « Suivant » pour le bouton d'envoi. Sinon le clic sur « Suivant », dont la validation est
            asynchrone, pouvait finir sur un bouton devenu `submit` et envoyer le formulaire dès l'arrivée
            à la dernière étape. */}
        {steps.isLast ? (
          <Button
            key="submit"
            type="button"
            onClick={() => submit()}
            disabled={isPending}
            className="h-10 rounded-md px-5 font-semibold"
          >
            {isPending ? <LoaderSpinner /> : <CheckIcon />}
            {isPending
              ? DECORATOR.button.saving
              : isEdit
                ? DECORATOR.button.submitUpdate
                : DECORATOR.button.submitCreate}
          </Button>
        ) : (
          <Button
            key="next"
            type="button"
            onClick={() => steps.next()}
            className="h-10 rounded-md px-5 font-semibold"
          >
            {DECORATOR.button.next}
            <ArrowRightIcon />
          </Button>
        )}
      </div>
    </form>
  )
}
