"use client"

import { InfoIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { ChoiceCardsField } from "@/components/shared/Inputs/choice-cards-field"
import { InputField } from "@/components/shared/Inputs/input-field"
import { LUX_FIELD, LUX_SELECT } from "@/components/shared/Inputs/lux-field"
import { SelectField } from "@/components/shared/Inputs/select-field"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Button } from "@/components/ui/button"
import { ROLE } from "@/constants/role"
import {
  ROLE_NAME_MAX_LENGTH,
  type RoleListItem,
} from "@/features/roles/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { useRoleForm } from "../../hooks/use-role-form"
import { countActions, toActionCountLabel } from "../../services/roles.utils"

const START_CARD =
  "border-lux-cream/12 bg-lux-surface-1 text-lux-cream hover:bg-lux-surface-3 has-[[data-checked]]:border-lux-gold/50 has-[[data-checked]]:bg-lux-gold/12 has-[:focus-visible]:shadow-lux-focus"

// Le formulaire de création d'un rôle : son nom, son point de départ (de zéro, ou la copie d'un rôle
// dont on reprend les actions) et sa place dans la hiérarchie. Les champs entrent en cascade à
// l'ouverture de la fenêtre. Pendant l'envoi, la fenêtre qui le porte ne se ferme pas
// (`useModalLock`).
export function RoleForm({
  roles,
  actorLevel,
  copyFrom,
  onSuccess,
  onCancel,
}: {
  roles: RoleListItem[]
  actorLevel: number
  copyFrom?: RoleListItem
  onSuccess: (role: RoleListItem) => void
  onCancel: () => void
}) {
  const { form, onSubmit, isPending, positions, start } = useRoleForm({
    roles,
    actorLevel,
    copyFrom,
    onSuccess,
  })
  useModalLock(isPending)

  // On copie les actions d'un rôle que l'on voit : la liste de la page.
  const copyOptions = roles.map((role) => ({
    value: role.id,
    label: `${role.name} · ${toActionCountLabel(countActions(role.permissions))}`,
  }))

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Reveal className="flex flex-col gap-5" stagger={0.05} from={{ y: 10 }}>
        <RevealItem>
          <InputField
            control={form.control}
            name="name"
            label={ROLE.form.name}
            placeholder={ROLE.form.namePlaceholder}
            hint={ROLE.form.nameHint}
            maxLength={ROLE_NAME_MAX_LENGTH}
            autoComplete="off"
            required
            {...LUX_FIELD}
          />
        </RevealItem>

        <RevealItem className="flex flex-col gap-3">
          <ChoiceCardsField
            control={form.control}
            name="start"
            label={ROLE.form.start}
            columns={2}
            options={[
              {
                value: "zero",
                label: ROLE.form.startZero,
                description: ROLE.form.startZeroHint,
              },
              {
                value: "copy",
                label: ROLE.form.startCopy,
                description: ROLE.form.startCopyHint,
              },
            ]}
            labelClassName={LUX_FIELD.labelClassName}
            cardClassName={START_CARD}
            titleClassName="text-lux-cream"
            descriptionClassName="text-lux-text-dim"
            indicatorClassName="border-lux-cream/30 group-has-[[data-checked]]/card:border-lux-gold"
            indicatorDotClassName="bg-lux-gold group-has-[[data-checked]]/card:scale-100"
          />
          {start === "copy" ? (
            <SelectField
              control={form.control}
              name="copyFromRoleId"
              label={ROLE.form.copyOf}
              placeholder={ROLE.form.copyPlaceholder}
              options={copyOptions}
              {...LUX_SELECT}
            />
          ) : null}
        </RevealItem>

        <RevealItem className="flex flex-col gap-1.5">
          <SelectField
            control={form.control}
            name="afterRoleId"
            label={ROLE.form.position}
            placeholder={ROLE.form.positionPlaceholder}
            options={positions}
            {...LUX_SELECT}
          />
          <p className="text-xs text-lux-text-dim">{ROLE.form.positionHint}</p>
        </RevealItem>

        <RevealItem className="flex items-start gap-2.5 rounded-md border border-lux-cream/12 bg-lux-surface-1 p-3.5 text-xs text-lux-text-dim">
          <InfoIcon
            aria-hidden
            className="mt-px size-4 shrink-0 text-lux-gold"
          />
          <p>{ROLE.form.info}</p>
        </RevealItem>
      </Reveal>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isPending}
          className="h-10 rounded-md px-5"
        >
          {ROLE.button.cancel}
        </Button>
        <Button
          type="submit"
          disabled={isPending}
          className="h-10 rounded-md px-5 font-semibold"
        >
          {isPending && <LoaderSpinner />}
          {isPending ? ROLE.button.creating : ROLE.button.createAndConfigure}
        </Button>
      </div>
    </form>
  )
}
