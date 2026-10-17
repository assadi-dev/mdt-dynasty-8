"use client"

import type { UseFormReturn } from "react-hook-form"

import {
  AnimatedForm,
  FormItem,
  SubmitButton,
} from "@/components/shared/Inputs/animated-form"
import { DatePickerField } from "@/components/shared/Inputs/date-picker-field"
import { EmailField } from "@/components/shared/Inputs/email-field"
import { InputField } from "@/components/shared/Inputs/input-field"
import { InputPassword } from "@/components/shared/Inputs/input-password"
import {
  LUX_DATE_PICKER,
  LUX_FIELD,
  LUX_RADIO,
} from "@/components/shared/Inputs/lux-field"
import { RadioGroupField } from "@/components/shared/Inputs/radio-group-field"
import { Button } from "@/components/ui/button"
import { birthDatePickerBounds } from "@/lib/iso-date"
import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy"

import { useCreateAdminForm } from "../../hooks/use-create-admin-form"
import {
  CREATE_ADMIN_STEPS,
  type CreateAdminValues,
} from "../../types/create-admin"
import { StepIndicator } from "../step-indicator"

const GENDER_OPTIONS = [
  { value: "male", label: "Homme" },
  { value: "female", label: "Femme" },
]

type StepProps = { form: UseFormReturn<CreateAdminValues> }

// Étape 1 : le compte (email et mot de passe).
function AccountStep({ form }: StepProps) {
  return (
    <>
      <FormItem>
        <EmailField
          control={form.control}
          name="email"
          label="Email"
          autoComplete="username"
          placeholder="admin@exemple.fr"
          {...LUX_FIELD}
        />
      </FormItem>

      <FormItem>
        <InputPassword
          control={form.control}
          name="password"
          label="Mot de passe"
          placeholder={`${MIN_PASSWORD_LENGTH} caractères minimum`}
          showStrength
          {...LUX_FIELD}
        />
      </FormItem>

      <FormItem>
        <InputPassword
          control={form.control}
          name="confirmPassword"
          label="Confirmer le mot de passe"
          autoComplete="new-password"
          placeholder="••••••••••••"
          {...LUX_FIELD}
        />
      </FormItem>

      <SubmitButton isSubmitting={false} pendingLabel="Continuer">
        Continuer
      </SubmitButton>
    </>
  )
}

// Étape 2 : la fiche employé liée au compte.
function EmployeeStep({ form, onBack }: StepProps & { onBack: () => void }) {
  const { isSubmitting } = form.formState

  return (
    <>
      <FormItem>
        <div className="grid gap-5 sm:grid-cols-2">
          <InputField
            control={form.control}
            name="firstName"
            label="Prénom"
            autoComplete="given-name"
            {...LUX_FIELD}
          />
          <InputField
            control={form.control}
            name="lastName"
            label="Nom"
            autoComplete="family-name"
            {...LUX_FIELD}
          />
        </div>
      </FormItem>

      <FormItem>
        <RadioGroupField
          control={form.control}
          name="gender"
          label="Genre"
          options={GENDER_OPTIONS}
          {...LUX_RADIO}
        />
      </FormItem>

      <FormItem>
        <InputField
          control={form.control}
          name="phone"
          label="Téléphone"
          type="tel"
          autoComplete="tel"
          placeholder="555-0142"
          {...LUX_FIELD}
        />
      </FormItem>

      <FormItem>
        <DatePickerField
          control={form.control}
          name="birthDate"
          label="Date de naissance (facultatif)"
          clearable
          {...birthDatePickerBounds()}
          {...LUX_DATE_PICKER}
        />
      </FormItem>

      <FormItem>
        <InputField
          control={form.control}
          name="iban"
          label="IBAN (facultatif)"
          autoComplete="off"
          {...LUX_FIELD}
        />
      </FormItem>

      <SubmitButton isSubmitting={isSubmitting} pendingLabel="Création…">
        Créer le compte Admin
      </SubmitButton>

      <FormItem>
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          disabled={isSubmitting}
          className="h-10 w-full rounded-md text-lux-text-nav hover:bg-lux-surface-3 hover:text-lux-cream dark:hover:bg-lux-surface-3"
        >
          Retour
        </Button>
      </FormItem>
    </>
  )
}

// Création du premier Admin en deux étapes : le compte, puis la fiche employé qui lui est
// rattachée (un compte est toujours lié à un employé). Un seul formulaire : les valeurs de
// l'étape 1 sont gardées quand on revient dessus.
export function CreateAdminForm() {
  const { form, step, onSubmit, goBack, serverError } = useCreateAdminForm()

  return (
    <AnimatedForm onSubmit={onSubmit} serverError={serverError}>
      <FormItem>
        <StepIndicator steps={CREATE_ADMIN_STEPS} current={step} />
      </FormItem>

      {step === 1 ? (
        <AccountStep key="account" form={form} />
      ) : (
        <EmployeeStep key="employee" form={form} onBack={goBack} />
      )}
    </AnimatedForm>
  )
}
