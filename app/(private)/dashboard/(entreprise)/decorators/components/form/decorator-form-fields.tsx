"use client"

import { AwardIcon, ClockIcon, MailIcon, PhoneIcon } from "lucide-react"
import type { Control } from "react-hook-form"

import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD, LUX_TEXTAREA } from "@/components/shared/Inputs/lux-field"
import { PhoneField } from "@/components/shared/Inputs/phone-field"
import { TextareaField } from "@/components/shared/Inputs/textarea-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { DECORATOR } from "@/constants/decorator"
import type { DecoratorFormDto } from "@/features/decorators/dto/schema"

const FIELD_ICON = "size-[15px] text-lux-muted"

// Étape 1 du formulaire (maquette `decorateurs-formulaire.html`) : Nom / Prénom (obligatoires), puis N°
// Téléphone (préfixe « 555- » verrouillé, chiffres seulement) / Email, tous deux facultatifs. `disabled` :
// lecture seule (modification sans `decorator:update`).
export function DecoratorIdentityFields({
  control,
  disabled = false,
}: {
  control: Control<DecoratorFormDto>
  disabled?: boolean
}) {
  const T = DECORATOR.form

  return (
    <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
      <RevealItem className="grid gap-5 sm:grid-cols-2">
        <InputField
          control={control}
          name="lastName"
          label={T.lastName}
          required
          disabled={disabled}
          autoComplete="off"
          {...LUX_FIELD}
        />
        <InputField
          control={control}
          name="firstName"
          label={T.firstName}
          required
          disabled={disabled}
          autoComplete="off"
          {...LUX_FIELD}
        />
      </RevealItem>

      <RevealItem className="grid gap-5 sm:grid-cols-2">
        <PhoneField
          control={control}
          name="phone"
          label={T.phone}
          disabled={disabled}
          placeholder={T.phonePlaceholder}
          icon={<PhoneIcon className={FIELD_ICON} />}
          prefixClassName="text-lux-muted"
          {...LUX_FIELD}
        />
        <InputField
          control={control}
          name="email"
          label={T.email}
          labelAddon={
            <span className="text-xs font-normal text-lux-text-dim">
              {T.optional}
            </span>
          }
          disabled={disabled}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          inputMode="email"
          placeholder={T.emailPlaceholder}
          icon={<MailIcon className={FIELD_ICON} />}
          {...LUX_FIELD}
        />
      </RevealItem>
    </Reveal>
  )
}

// Étape 2 : le profil de décoration — expérience et temps de création moyen (textes libres, sur une rangée),
// puis le type de décoration (zone de texte avec son aide). Tout est facultatif.
export function DecoratorProfileFields({
  control,
  disabled = false,
}: {
  control: Control<DecoratorFormDto>
  disabled?: boolean
}) {
  const T = DECORATOR.form

  return (
    <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
      <RevealItem className="grid gap-5 sm:grid-cols-2">
        <InputField
          control={control}
          name="experience"
          label={T.experience}
          disabled={disabled}
          autoComplete="off"
          placeholder={T.experiencePlaceholder}
          icon={<AwardIcon className={FIELD_ICON} />}
          {...LUX_FIELD}
        />
        <InputField
          control={control}
          name="averageCreationTime"
          label={T.averageCreationTime}
          disabled={disabled}
          autoComplete="off"
          placeholder={T.averageCreationTimePlaceholder}
          icon={<ClockIcon className={FIELD_ICON} />}
          {...LUX_FIELD}
        />
      </RevealItem>

      <RevealItem>
        <TextareaField
          control={control}
          name="decorationType"
          label={T.decorationType}
          hint={T.decorationTypeHint}
          disabled={disabled}
          rows={4}
          placeholder={T.decorationTypePlaceholder}
          {...LUX_TEXTAREA}
          hintClassName="text-lux-text-dim"
        />
      </RevealItem>
    </Reveal>
  )
}
