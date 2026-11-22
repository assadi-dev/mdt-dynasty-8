"use client"

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  AtSignIcon,
  CheckIcon,
  CopyIcon,
  RefreshCwIcon,
} from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { ServerErrorAlert } from "@/components/shared/Inputs/server-error-alert"
import { StepTransition } from "@/components/shared/Motion/step-transition"
import { FormStepper } from "@/components/shared/Stepper/form-stepper"
import { Button } from "@/components/ui/button"
import { EMPLOYEE } from "@/constants/employee"
import { ACCOUNT_EMAIL_DOMAIN } from "@/core/accounts"
import { useModalLock } from "@/hooks/use-modal-lock"
import { useShakeOnError } from "@/hooks/use-shake-on-error"

import { useEmployeeForm } from "../../hooks/use-employee-form"
import { useEmployeeGradeOptions } from "../../hooks/use-employee-grade-options"
import { useEmployeeZoneOptions } from "../../hooks/use-employee-zone-options"
import { EmployeeProfileFields } from "./employee-profile-fields"
import { LoginCheckButton } from "./login-check-button"
import { ZonesField } from "./zones-field"

const FIELD_ICON = "size-[15px] text-muted-foreground"

const ICON_BUTTON =
  "size-8 rounded-md text-muted-foreground hover:bg-foreground/8 hover:text-foreground dark:hover:bg-foreground/8"

// Marge du conteneur des étapes : le halo de focus des champs n'est pas rogné sur les bords.
const STEP_INSET = 4

// Le domaine est verrouillé : un email collé en entier ne garde que sa partie avant `@`.
const toLogin = (value: string) => value.split("@")[0].toLowerCase()

// Formulaire « Ajouter un employé » (maquette `s518m2`), en deux étapes repérées par des pastilles
// sans libellé :
//  1. la fiche : nom, prénom, grade (seulement ceux que l'utilisateur peut donner, `assignable`),
//     genre (seul sur sa rangée, Homme ou Femme), téléphone, IBAN — pas de secteurs ;
//  2. le compte de connexion, sans en-tête : email — l'identifiant seul (pré-rempli, `prenom.nom`),
//     le domaine `@<domaine>` verrouillé en suffixe —, mot de passe, chacun sur sa rangée, puis
//     l'affectation : les zones où l'employé travaille (choix multiples, facultatif ; absente sans
//     `zone:read`). Le formulaire ne s'envoie qu'à cette étape.
// « Suivant » valide l'étape avant d'avancer ; « Retour » revient sans rien perdre. Pas
// d'« Annuler » : la croix de la fenêtre la ferme. Pendant l'envoi, la fenêtre ne se ferme pas
// (`useModalLock`).
export function EmployeeForm({ onSuccess }: { onSuccess: () => void }) {
  const {
    form,
    onSubmit,
    submit,
    step,
    direction,
    isLastStep,
    next,
    back,
    goBackTo,
    isPending,
    serverError,
    loginCheck,
    regeneratePassword,
    copyPassword,
  } = useEmployeeForm({ onSuccess })
  useModalLock(isPending)
  // Le formulaire se secoue à chaque refus du serveur, comme celui de connexion.
  const shake = useShakeOnError<HTMLFormElement>(serverError)

  const { options: gradeOptions, isReady: isGradesReady } =
    useEmployeeGradeOptions()
  const zones = useEmployeeZoneOptions()

  const profileStep = (
    <EmployeeProfileFields
      control={form.control}
      gradeOptions={gradeOptions}
      gradeDisabled={!isGradesReady}
    />
  )

  // L'alerte du refus du serveur est sous le dernier champ, hors du conteneur des champs : leur `gap-5`
  // ne s'ajoute pas à la marge de l'alerte (qui se déplie avec elle).
  const accountStep = (
    <div>
      <div className="flex flex-col gap-5">
        <InputField
          control={form.control}
          name="login"
          label={EMPLOYEE.form.email}
          required
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={EMPLOYEE.form.loginPlaceholder}
          icon={<AtSignIcon className={FIELD_ICON} />}
          transform={toLogin}
          suffix={
            <span className="pointer-events-none rounded-sm bg-foreground/8 px-2.5 py-1 text-[13px] text-muted-foreground select-none">
              @{ACCOUNT_EMAIL_DOMAIN}
            </span>
          }
          {...LUX_FIELD}
          className={`${LUX_FIELD.className} pr-32`}
        />
        <InputField
          control={form.control}
          name="password"
          label={EMPLOYEE.form.password}
          hint={EMPLOYEE.form.passwordHint}
          readOnly
          autoComplete="off"
          spellCheck={false}
          suffix={
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={EMPLOYEE.form.regeneratePassword}
                onClick={regeneratePassword}
                className={ICON_BUTTON}
              >
                <RefreshCwIcon />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={EMPLOYEE.form.copyPassword}
                onClick={copyPassword}
                className={ICON_BUTTON}
              >
                <CopyIcon />
              </Button>
            </>
          }
          {...LUX_FIELD}
          className={`${LUX_FIELD.className} pr-20 font-mono text-gold-soft`}
          hintClassName="text-meta"
        />
        {zones.isForbidden ? null : (
          <ZonesField
            control={form.control}
            options={zones.options}
            isPending={zones.isPending}
            isError={zones.isError}
          />
        )}
      </div>
      <ServerErrorAlert message={serverError} placement="below" />
    </div>
  )

  return (
    <form
      ref={shake}
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-5"
    >
      <FormStepper
        label={EMPLOYEE.form.steps.label}
        names={EMPLOYEE.form.steps.names}
        current={step}
        onSelect={goBackTo}
      />

      <StepTransition stepKey={step} direction={direction} inset={STEP_INSET}>
        {isLastStep ? accountStep : profileStep}
      </StepTransition>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {/* Pas d'« Annuler » : la croix de la fenêtre la ferme. « Retour » à partir de la 2e étape. */}
        {step > 0 ? (
          <Button
            type="button"
            variant="outline"
            onClick={back}
            disabled={isPending}
            className="h-10 rounded-md px-5"
          >
            <ArrowLeftIcon />
            {EMPLOYEE.button.back}
          </Button>
        ) : null}
        {/* Deux boutons distincts (`key`), tous deux `button` : React ne réutilise pas l'élément de
            « Suivant » pour « Ajouter l'employé ». Sinon le clic sur « Suivant », dont la
            validation est asynchrone, pouvait finir sur un bouton devenu `submit` et envoyer le
            formulaire dès l'arrivée à la 2e étape. */}
        {isLastStep ? (
          <Button
            key="submit"
            type="button"
            onClick={() => submit()}
            disabled={isPending}
            className="h-10 rounded-md px-5 font-semibold"
          >
            {isPending ? <LoaderSpinner /> : <CheckIcon />}
            {isPending ? EMPLOYEE.button.saving : EMPLOYEE.button.submitCreate}
          </Button>
        ) : (
          <Button
            key="next"
            type="button"
            onClick={next}
            className="h-10 rounded-md px-5 font-semibold"
          >
            {EMPLOYEE.button.next}
            <ArrowRightIcon />
          </Button>
        )}
      </div>
    </form>
  )
}
