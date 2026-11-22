"use client"

import { GlobeIcon } from "lucide-react"
import { useWatch } from "react-hook-form"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD, LUX_SWITCH } from "@/components/shared/Inputs/lux-field"
import { SwitchField } from "@/components/shared/Inputs/switch-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { LINK } from "@/constants/link"
import {
  LINK_DESCRIPTION_MAX_LENGTH,
  LINK_TITLE_MAX_LENGTH,
  LINK_URL_MAX_LENGTH,
  type Link,
} from "@/features/links/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { useLinkForm } from "../../hooks/use-link-form"

// Formulaire d'ajout (sans `link`) ou de modification d'un lien : Titre, Description (50
// caractères au plus, compteur à droite du libellé) et Lien. Le switch « Public » ne se propose
// qu'à qui peut publier (`canPublish`) ; l'API refuse de toute façon. Les champs entrent en cascade
// à l'ouverture de la fenêtre. Pendant l'envoi, la fenêtre qui le porte ne se ferme pas
// (`useModalLock`).
export function LinkForm({
  link,
  canPublish,
  onSuccess,
  onCancel,
}: {
  link?: Link
  canPublish: boolean
  onSuccess: () => void
  onCancel: () => void
}) {
  const { form, onSubmit, isPending } = useLinkForm({
    link,
    canPublish,
    onSuccess,
  })
  useModalLock(isPending)
  const description = useWatch({ control: form.control, name: "description" })
  const { isDirty } = form.formState
  // Une modification sans changement n'a rien à enregistrer.
  const isSubmitDisabled = isPending || (link !== undefined && !isDirty)

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
        <RevealItem>
          <InputField
            control={form.control}
            name="title"
            label={LINK.form.title}
            required
            autoComplete="off"
            maxLength={LINK_TITLE_MAX_LENGTH}
            placeholder={LINK.form.titlePlaceholder}
            {...LUX_FIELD}
          />
        </RevealItem>

        <RevealItem>
          <InputField
            control={form.control}
            name="description"
            label={LINK.form.description}
            autoComplete="off"
            maxLength={LINK_DESCRIPTION_MAX_LENGTH}
            placeholder={LINK.form.descriptionPlaceholder}
            labelAddon={
              <span className="text-[11px] leading-[13px] font-medium text-muted-foreground">
                {(description ?? "").length} / {LINK_DESCRIPTION_MAX_LENGTH}
              </span>
            }
            {...LUX_FIELD}
          />
        </RevealItem>

        <RevealItem>
          <InputField
            control={form.control}
            name="url"
            label={LINK.form.url}
            required
            type="url"
            inputMode="url"
            autoComplete="off"
            maxLength={LINK_URL_MAX_LENGTH}
            placeholder={LINK.form.urlPlaceholder}
            hint={LINK.form.urlHint}
            icon={<GlobeIcon className="size-[15px] text-muted-foreground" />}
            {...LUX_FIELD}
            className={`${LUX_FIELD.className} font-mono text-[13px]`}
          />
        </RevealItem>

        {canPublish ? (
          <RevealItem>
            <SwitchField
              control={form.control}
              name="isPublic"
              label={LINK.form.isPublic}
              hint={LINK.form.isPublicHint}
              {...LUX_SWITCH}
              className="border-primary/25 bg-primary/8"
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
          {LINK.button.cancel}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitDisabled}
          className="h-10 rounded-md px-5 font-semibold"
        >
          {isPending ? <LoaderSpinner /> : null}
          {isPending
            ? LINK.button.saving
            : link
              ? LINK.button.update
              : LINK.button.submitCreate}
        </Button>
      </div>
    </form>
  )
}
