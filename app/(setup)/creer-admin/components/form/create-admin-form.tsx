"use client"

import {
  AnimatedForm,
  FormItem,
  SubmitButton,
} from "@/components/shared/Inputs/animated-form"
import { EmailField } from "@/components/shared/Inputs/email-field"
import { InputField } from "@/components/shared/Inputs/input-field"
import { InputPassword } from "@/components/shared/Inputs/input-password"
import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy"

import { useCreateAdminForm } from "../../hooks/use-create-admin-form"

export function CreateAdminForm() {
  const { form, onSubmit, serverError } = useCreateAdminForm()
  const { isSubmitting } = form.formState

  return (
    <AnimatedForm onSubmit={onSubmit} serverError={serverError}>
      <FormItem>
        <InputField
          control={form.control}
          name="name"
          label="Nom complet"
          autoComplete="name"
          placeholder="Prénom Nom"
          {...LUX_FIELD}
        />
      </FormItem>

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

      <SubmitButton isSubmitting={isSubmitting} pendingLabel="Création…">
        Créer le compte Admin
      </SubmitButton>
    </AnimatedForm>
  )
}
