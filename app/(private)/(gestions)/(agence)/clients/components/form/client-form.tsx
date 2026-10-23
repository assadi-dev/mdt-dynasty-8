"use client"

import { Controller } from "react-hook-form"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD, LUX_RADIO } from "@/components/shared/Inputs/lux-field"
import { RadioGroupField } from "@/components/shared/Inputs/radio-group-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { useClientForm } from "../../hooks/use-client-form"
import { GENDER_OPTIONS } from "../../services/clients.utils"

// Formulaire d'ajout (sans `client`) ou de modification d'un client. Les champs entrent en
// cascade à l'ouverture de la fenêtre. « Personnage décédé » ne se propose qu'en modification :
// on n'ajoute pas un client déjà décédé. Pendant l'envoi, la fenêtre qui le porte ne se ferme
// pas (`useModalLock`).
export function ClientForm({
  client,
  onSuccess,
  onCancel,
}: {
  client?: Client
  onSuccess: () => void
  onCancel: () => void
}) {
  const { form, onSubmit, isPending } = useClientForm({ client, onSuccess })
  useModalLock(isPending)
  const { isDirty } = form.formState
  // Une modification sans changement n'a rien à enregistrer.
  const isSubmitDisabled = isPending || (client !== undefined && !isDirty)

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
        <RevealItem className="grid gap-5 sm:grid-cols-2">
          <InputField
            control={form.control}
            name="lastName"
            label={CLIENT.form.lastName}
            autoComplete="off"
            {...LUX_FIELD}
          />
          <InputField
            control={form.control}
            name="firstName"
            label={CLIENT.form.firstName}
            autoComplete="off"
            {...LUX_FIELD}
          />
        </RevealItem>

        <RevealItem>
          <RadioGroupField
            control={form.control}
            name="gender"
            label={CLIENT.form.gender}
            options={GENDER_OPTIONS}
            {...LUX_RADIO}
          />
        </RevealItem>

        <RevealItem>
          <InputField
            control={form.control}
            name="phone"
            label={CLIENT.form.phone}
            type="tel"
            autoComplete="off"
            placeholder={CLIENT.form.phonePlaceholder}
            {...LUX_FIELD}
          />
        </RevealItem>

        {client ? (
          <RevealItem>
            <Controller
              control={form.control}
              name="isDead"
              render={({ field }) => (
                <label className="flex cursor-pointer items-start justify-between gap-4 rounded-md border border-lux-cream/12 bg-lux-surface-1 p-3.5">
                  <span className="flex flex-col gap-1">
                    <span className="text-sm font-medium text-lux-cream">
                      {CLIENT.form.isDead}
                    </span>
                    <span className="text-xs text-lux-text-dim">
                      {CLIENT.form.isDeadHint}
                    </span>
                  </span>
                  <Switch
                    aria-label={CLIENT.form.isDead}
                    checked={field.value ?? false}
                    onCheckedChange={field.onChange}
                  />
                </label>
              )}
            />
          </RevealItem>
        ) : null}
      </Reveal>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isPending}
          className="h-10 rounded-md px-5"
        >
          {CLIENT.button.cancel}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitDisabled}
          className="h-10 rounded-md px-5 font-semibold"
        >
          {isPending ? <LoaderSpinner /> : null}
          {isPending
            ? CLIENT.button.saving
            : client
              ? CLIENT.button.update
              : CLIENT.form.createTitle}
        </Button>
      </div>
    </form>
  )
}
