"use client"

import { KeyRoundIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { InputPassword } from "@/components/shared/Inputs/input-password"
import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { ServerErrorAlert } from "@/components/shared/Inputs/server-error-alert"
import { Button } from "@/components/ui/button"

import { useChangePasswordForm } from "../../hooks/use-change-password-form"
import { SectionCard } from "../section-card"
import { GOLD_OUTLINE_BUTTON } from "./form-styles"

export function ChangePasswordForm({
  passwordAgeLabel,
}: {
  // « Modifié pour la dernière fois il y a 3 mois. », calculé côté serveur.
  passwordAgeLabel: string
}) {
  const { form, onSubmit, serverError } = useChangePasswordForm()
  const { isSubmitting } = form.formState

  return (
    <SectionCard
      icon={KeyRoundIcon}
      title="Mot de passe"
      description={passwordAgeLabel}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <ServerErrorAlert message={serverError} />

        <InputPassword
          control={form.control}
          name="currentPassword"
          label="Mot de passe actuel"
          placeholder="••••••••••"
          {...LUX_FIELD}
        />

        <InputPassword
          control={form.control}
          name="newPassword"
          label="Nouveau mot de passe"
          placeholder="••••••••••••"
          showStrength
          {...LUX_FIELD}
        />

        <InputPassword
          control={form.control}
          name="confirmPassword"
          label="Confirmer le nouveau mot de passe"
          placeholder="••••••••••••"
          autoComplete="new-password"
          {...LUX_FIELD}
        />

        <Button
          type="submit"
          variant="outline"
          disabled={isSubmitting}
          className={GOLD_OUTLINE_BUTTON}
        >
          {isSubmitting && <LoaderSpinner />}
          {isSubmitting ? "Modification…" : "Changer le mot de passe"}
        </Button>
      </form>
    </SectionCard>
  )
}
