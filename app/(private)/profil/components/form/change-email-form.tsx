"use client"

import { InfoIcon, MailIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { EmailField } from "@/components/shared/Inputs/email-field"
import { InputPassword } from "@/components/shared/Inputs/input-password"
import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { ServerErrorAlert } from "@/components/shared/Inputs/server-error-alert"
import { Button } from "@/components/ui/button"

import { useChangeEmailForm } from "../../hooks/use-change-email-form"
import { SectionCard } from "../section-card"
import { GOLD_OUTLINE_BUTTON } from "./form-styles"

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const { form, onSubmit, serverError } = useChangeEmailForm()
  const { isSubmitting } = form.formState

  return (
    <SectionCard
      icon={MailIcon}
      title="Adresse e-mail"
      description="Utilisée pour vous connecter."
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <ServerErrorAlert message={serverError} />

        <dl className="flex flex-col gap-2">
          <dt className="text-sm font-medium text-lux-text-soft">
            Adresse actuelle
          </dt>
          <dd className="flex h-11 items-center truncate rounded-md border border-lux-cream/8 bg-lux-ink px-3.5 text-sm text-lux-text-soft">
            {currentEmail}
          </dd>
        </dl>

        <EmailField
          control={form.control}
          name="newEmail"
          label="Nouvelle adresse e-mail"
          placeholder="nouvelle@adresse.com"
          autoComplete="off"
          {...LUX_FIELD}
        />

        <InputPassword
          control={form.control}
          name="currentPassword"
          label="Mot de passe actuel"
          placeholder="••••••••••"
          {...LUX_FIELD}
        />

        <p className="flex items-start gap-2 rounded-md border border-lux-gold/25 bg-lux-gold/8 px-3.5 py-2.5 text-xs text-lux-text-soft">
          <InfoIcon
            aria-hidden="true"
            className="mt-px size-3.5 shrink-0 text-lux-gold"
          />
          Le changement est immédiat : aucun e-mail de confirmation n&apos;est
          envoyé. Utilisez la nouvelle adresse dès votre prochaine connexion.
        </p>

        <Button
          type="submit"
          variant="outline"
          disabled={isSubmitting}
          className={GOLD_OUTLINE_BUTTON}
        >
          {isSubmitting && <LoaderSpinner />}
          {isSubmitting ? "Mise à jour…" : "Mettre à jour l'e-mail"}
        </Button>
      </form>
    </SectionCard>
  )
}
