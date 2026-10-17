"use client"

import {
  AnimatedForm,
  FormItem,
  SubmitButton,
} from "@/components/shared/Inputs/animated-form"
import { EmailField } from "@/components/shared/Inputs/email-field"
import { InputField } from "@/components/shared/Inputs/input-field"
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
        <InputField
          control={form.control}
          name="password"
          label="Mot de passe"
          type="password"
          autoComplete="new-password"
          placeholder={`${MIN_PASSWORD_LENGTH} caractères minimum`}
          {...LUX_FIELD}
        />
      </FormItem>

      <FormItem>
        <InputField
          control={form.control}
          name="confirmPassword"
          label="Confirmer le mot de passe"
          type="password"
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
