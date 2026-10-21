"use client"

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  AtSignIcon,
  CheckIcon,
  CopyIcon,
  LandmarkIcon,
  PhoneIcon,
  RefreshCwIcon,
} from "lucide-react"
import { useMemo } from "react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { InputField } from "@/components/shared/Inputs/input-field"
import {
  LUX_FIELD,
  LUX_RADIO,
  LUX_SELECT,
} from "@/components/shared/Inputs/lux-field"
import { RadioGroupField } from "@/components/shared/Inputs/radio-group-field"
import { SelectField } from "@/components/shared/Inputs/select-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { StepTransition } from "@/components/shared/Motion/step-transition"
import { Button } from "@/components/ui/button"
import { EMPLOYEE } from "@/constants/employee"
import { ACCOUNT_EMAIL_DOMAIN } from "@/core/accounts"
import { useModalLock } from "@/hooks/use-modal-lock"

import { useEmployeeForm } from "../../hooks/use-employee-form"
import { useFetchEmployeeGrades } from "../../hooks/use-fetch-employee-grades"
import { GENDER_OPTIONS, toGradeLabel } from "../../services/employees.utils"
import { EmployeeFormStepper } from "./employee-form-stepper"

const FIELD_ICON = "size-[15px] text-lux-muted"

const ICON_BUTTON =
  "size-8 rounded-md text-lux-muted hover:bg-lux-cream/8 hover:text-lux-cream dark:hover:bg-lux-cream/8"

// Marge du conteneur des étapes : le halo de focus des champs n'est pas rogné sur les bords.
const STEP_INSET = 4

const toUpperCase = (value: string) => value.toUpperCase()
// Le domaine est verrouillé : un email collé en entier ne garde que sa partie avant `@`.
const toLogin = (value: string) => value.split("@")[0].toLowerCase()

// Formulaire « Ajouter un employé » (maquette `s518m2`), en deux étapes repérées par des pastilles
// sans libellé :
//  1. la fiche : nom, prénom, grade (seulement ceux que l'utilisateur peut donner, `assignable`),
//     genre (seul sur sa rangée, Homme ou Femme), téléphone, IBAN — pas de secteurs ;
//  2. le compte de connexion, sans en-tête : email — l'identifiant seul (pré-rempli, `prenom.nom`),
//     le domaine `@<domaine>` verrouillé en suffixe — et mot de passe, chacun sur sa rangée. Le
//     formulaire ne s'envoie qu'à cette étape.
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
    regeneratePassword,
    copyPassword,
  } = useEmployeeForm({ onSuccess })
  useModalLock(isPending)

  const { data: grades } = useFetchEmployeeGrades()
  const gradeOptions = useMemo(
    () =>
      (grades ?? [])
        .filter((grade) => grade.assignable)
        .map((grade) => ({ value: grade.id, label: toGradeLabel(grade) })),
    [grades]
  )

  const profileStep = (
    <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
      <RevealItem className="grid gap-5 sm:grid-cols-2">
        <InputField
          control={form.control}
          name="lastName"
          label={EMPLOYEE.form.lastName}
          required
          autoComplete="off"
          {...LUX_FIELD}
        />
        <InputField
          control={form.control}
          name="firstName"
          label={EMPLOYEE.form.firstName}
          required
          autoComplete="off"
          {...LUX_FIELD}
        />
      </RevealItem>

      <RevealItem>
        <SelectField
          control={form.control}
          name="roleId"
          label={EMPLOYEE.form.grade}
          placeholder={EMPLOYEE.form.gradePlaceholder}
          options={gradeOptions}
          disabled={!grades}
          required
          {...LUX_SELECT}
        />
      </RevealItem>

      <RevealItem>
        <RadioGroupField
          control={form.control}
          name="gender"
          label={EMPLOYEE.form.gender}
          options={GENDER_OPTIONS}
          {...LUX_RADIO}
        />
      </RevealItem>

      <RevealItem className="grid gap-5 sm:grid-cols-2">
        <InputField
          control={form.control}
          name="phone"
          label={EMPLOYEE.form.phone}
          type="tel"
          required
          autoComplete="off"
          placeholder={EMPLOYEE.form.phonePlaceholder}
          icon={<PhoneIcon className={FIELD_ICON} />}
          {...LUX_FIELD}
        />
        <InputField
          control={form.control}
          name="iban"
          label={EMPLOYEE.form.iban}
          autoComplete="off"
          placeholder={EMPLOYEE.form.ibanPlaceholder}
          icon={<LandmarkIcon className={FIELD_ICON} />}
          transform={toUpperCase}
          {...LUX_FIELD}
          className={`${LUX_FIELD.className} font-mono tracking-wide`}
        />
      </RevealItem>
    </Reveal>
  )

  const accountStep = (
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
          <span className="pointer-events-none rounded-sm bg-lux-cream/8 px-2.5 py-1 text-[13px] text-lux-muted select-none">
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
        className={`${LUX_FIELD.className} pr-20 font-mono text-lux-gold-soft`}
        hintClassName="text-lux-text-dim"
      />
    </div>
  )

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <EmployeeFormStepper current={step} onBack={goBackTo} />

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
