"use client"

import { Loader2Icon, LockIcon, UserRoundIcon } from "lucide-react"

import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD } from "@/components/shared/Inputs/lux-field"
import { ServerErrorAlert } from "@/components/shared/Inputs/server-error-alert"
import { Button } from "@/components/ui/button"
import type { EmployeeProfile } from "@/features/employees/dto/schema"
import { cn } from "@/lib/utils"

import { usePersonalInfoForm } from "../../hooks/use-personal-info-form"
import { normalizeIban } from "../../services/format"
import { LockedField } from "../locked-field"
import { SectionCard } from "../section-card"

const DATE_FIELD_CLASS_NAME = cn(LUX_FIELD.className, "scheme-dark")

function FieldGroup({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-4 text-[11px] font-semibold tracking-widest text-lux-text-dim uppercase">
        {title}
      </legend>
      {children}
    </fieldset>
  )
}

export function PersonalInfoForm({
  profile,
  updatedAtLabel,
}: {
  profile: EmployeeProfile
  // « 28 sept. 2026 », formaté côté serveur : un fuseau différent côté navigateur ferait
  // diverger le rendu serveur et le rendu client.
  updatedAtLabel: string
}) {
  const { form, onSubmit, onCancel, serverError } = usePersonalInfoForm(profile)
  const { isSubmitting, isDirty } = form.formState

  return (
    <SectionCard
      icon={UserRoundIcon}
      title="Informations personnelles"
      description="Ces informations apparaissent sur votre fiche du trombinoscope et dans les documents de l'agence."
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <ServerErrorAlert message={serverError} />

        <FieldGroup title="Identité">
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
            <InputField
              control={form.control}
              name="birthDate"
              label="Date de naissance (facultatif)"
              type="date"
              autoComplete="bday"
              {...LUX_FIELD}
              className={DATE_FIELD_CLASS_NAME}
            />
            <InputField
              control={form.control}
              name="phone"
              label="Téléphone"
              type="tel"
              autoComplete="tel"
              placeholder="555-0142"
              {...LUX_FIELD}
            />
          </div>
        </FieldGroup>

        <FieldGroup title="Agence">
          <div className="grid gap-5 sm:grid-cols-2">
            <LockedField label="Poste" value={profile.grade || "Sans rôle"} />
            <LockedField
              label="IBAN"
              value={
                profile.iban ? normalizeIban(profile.iban) : "Non renseigné"
              }
            />
            <div className="sm:col-span-2">
              <LockedField
                label="Secteurs"
                value={profile.sectors.join(", ") || "Aucun"}
              />
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-lux-text-dim">
            <LockIcon aria-hidden="true" className="size-3" />
            Modifiable uniquement par un administrateur.
          </p>
        </FieldGroup>

        <div className="flex flex-col-reverse gap-3 border-t border-lux-cream/12 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-lux-text-dim">
            Dernière modification le {updatedAtLabel}
          </p>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={!isDirty || isSubmitting}
              className="h-10 flex-1 rounded-md px-5 sm:flex-none"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={!isDirty || isSubmitting}
              className="h-10 flex-1 rounded-md px-5 font-semibold sm:flex-none"
            >
              {isSubmitting && <Loader2Icon className="animate-spin" />}
              {isSubmitting ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </div>
      </form>
    </SectionCard>
  )
}
