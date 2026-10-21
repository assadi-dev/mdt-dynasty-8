"use client"

import { Controller } from "react-hook-form"

import {
  AnimatedForm,
  FormItem,
  SubmitButton,
} from "@/components/shared/Inputs/animated-form"
import { EmailField } from "@/components/shared/Inputs/email-field"
import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { ACCOUNT_EMAIL_DOMAIN } from "@/core/accounts"

import { useLoginForm } from "../../hooks/use-login-form"

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const { form, onSubmit, serverError } = useLoginForm(callbackUrl)
  const { isSubmitting } = form.formState

  return (
    <AnimatedForm onSubmit={onSubmit} serverError={serverError}>
      <FormItem>
        <EmailField
          control={form.control}
          name="email"
          label="Email"
          autoComplete="username"
          placeholder={`prenom.nom@${ACCOUNT_EMAIL_DOMAIN}`}
          {...LUX_FIELD}
        />
      </FormItem>

      <FormItem>
        <InputField
          control={form.control}
          name="password"
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••••••"
          {...LUX_FIELD}
        />
      </FormItem>

      <FormItem>
        <Controller
          control={form.control}
          name="rememberMe"
          render={({ field }) => (
            <Label className="w-fit cursor-pointer gap-2.5 text-lux-text-soft">
              <Checkbox
                name={field.name}
                ref={field.ref}
                checked={field.value}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
                className="border-lux-cream/30"
              />
              Se souvenir de moi
            </Label>
          )}
        />
      </FormItem>

      <SubmitButton isSubmitting={isSubmitting} pendingLabel="Connexion…">
        Se connecter
      </SubmitButton>
    </AnimatedForm>
  )
}
