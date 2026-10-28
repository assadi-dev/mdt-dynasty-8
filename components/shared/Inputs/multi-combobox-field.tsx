"use client"

import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox"
import { cn } from "@/lib/utils"

import { FieldError } from "./field-error"
import { FieldLabel } from "./field-label"

export type MultiComboboxFieldOption = {
  value: string
  label: string
  // Une seconde ligne sous le nom, dans la liste (la description d'une taxe).
  description?: string | null
  // Un complément à droite du nom, dans la liste comme dans le jeton (« + 7 % »).
  detail?: string
}

export type MultiComboboxFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  options: MultiComboboxFieldOption[]
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  // Affiché dans le champ tant que rien n'est choisi.
  placeholder?: string
  // Affiché dans la liste quand la recherche ne trouve rien.
  emptyText: string
  // Le nom accessible de la croix d'un jeton : « Retirer Taxe de vente ».
  removeLabel: (option: MultiComboboxFieldOption) => string
  disabled?: boolean
  // Champ obligatoire : un astérisque suit le libellé et `aria-required` le dit au champ.
  required?: boolean
  // À droite du libellé : « (facultatif) ».
  labelAddon?: React.ReactNode
  // Une ligne d'aide sous le champ, reliée au champ.
  hint?: string
  labelClassName?: string
  requiredClassName?: string
  hintClassName?: string
  errorClassName?: string
  // Le cadre du champ (hauteur, bordure, fond, halo de focus) : c'est lui qui porte les jetons et le champ
  // de saisie. Le texte saisi se règle par `*:data-[slot=combobox-chip-input]:`.
  chipsClassName?: string
  // Un jeton (un choix déjà fait).
  chipClassName?: string
  // Nombre de jetons montrés au plus : les choix suivants se résument en « +2 autres » (`overflowLabel`) et le champ
  // garde une hauteur stable. Les choix cachés restent faits : la liste les coche, on les retire depuis elle.
  // Sans limite (défaut), tous les jetons s'affichent et le champ grandit avec eux.
  maxVisibleChips?: number
  overflowLabel?: (hiddenCount: number) => string
  overflowClassName?: string
  // Une ligne de la liste.
  itemClassName?: string
  // La liste est rendue dans un portail, hors du thème de la page : y poser la classe de thème
  // (ex. `theme-lux`).
  contentClassName?: string
}

// Liste déroulante à **choix multiples** avec recherche (shadcn `Combobox` en mode `multiple`, Base UI),
// branchée sur React Hook Form : libellé, jetons des choix faits suivis du champ de saisie qui filtre la liste
// au fil de la frappe, message d'erreur animé. Choisir une ligne l'ajoute (la liste reste ouverte pour en
// ajouter d'autres), la croix d'un jeton ou Retour arrière la retire. La valeur du champ est la liste des
// valeurs choisies, dans l'ordre des choix, `[]` tant qu'aucune ne l'est. Clavier : flèches pour parcourir,
// Entrée pour choisir, Échap pour fermer, flèche gauche depuis le début du champ pour atteindre les jetons.
//
//   <MultiComboboxField control={form.control} name="taxIds" label="Taxes" emptyText="Aucune taxe"
//     placeholder="Choisir des taxes" removeLabel={(tax) => `Retirer ${tax.label}`} options={taxes} />
export function MultiComboboxField<TValues extends FieldValues>({
  control,
  name,
  label,
  options,
  id,
  placeholder,
  emptyText,
  removeLabel,
  disabled,
  required,
  labelAddon,
  hint,
  labelClassName,
  requiredClassName,
  hintClassName,
  errorClassName,
  chipsClassName,
  chipClassName,
  maxVisibleChips,
  overflowLabel = (count) => `+${count}`,
  overflowClassName,
  itemClassName,
  contentClassName,
}: MultiComboboxFieldProps<TValues>) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`
  // La liste s'ouvre sous tout le cadre (jetons compris), pas sous le seul champ de saisie.
  const anchor = useComboboxAnchor()

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message
        const values: string[] = field.value ?? []
        // Les choix faits, dans l'ordre où ils ont été faits ; un choix qui n'est plus dans la liste est omis.
        const selected = values.flatMap((value) => {
          const option = options.find((item) => item.value === value)
          return option ? [option] : []
        })

        return (
          <div className="flex flex-col gap-2">
            <FieldLabel
              htmlFor={inputId}
              required={required}
              addon={labelAddon}
              className={labelClassName}
              requiredClassName={requiredClassName}
            >
              {label}
            </FieldLabel>

            <Combobox
              multiple
              items={options}
              value={selected}
              disabled={disabled}
              // Les options sont reconstruites à chaque rendu : on compare les valeurs, pas les références.
              isItemEqualToValue={(item, value) => item.value === value.value}
              onValueChange={(next) =>
                field.onChange(next.map((option) => option.value))
              }
              onOpenChange={(open) => {
                if (!open) field.onBlur()
              }}
            >
              <ComboboxChips ref={anchor} className={chipsClassName}>
                <ComboboxValue>
                  {(chosen: MultiComboboxFieldOption[]) => {
                    const visible =
                      maxVisibleChips === undefined
                        ? chosen
                        : chosen.slice(0, maxVisibleChips)
                    const hiddenCount = chosen.length - visible.length
                    return (
                      <>
                        {visible.map((option) => (
                          <ComboboxChip
                            key={option.value}
                            removeLabel={removeLabel(option)}
                            className={chipClassName}
                          >
                            {option.label}
                            {option.detail ? ` ${option.detail}` : null}
                          </ComboboxChip>
                        ))}
                        {hiddenCount > 0 ? (
                          <span
                            data-slot="multi-combobox-overflow"
                            className={cn(
                              "px-1 text-xs font-medium whitespace-nowrap text-muted-foreground",
                              overflowClassName
                            )}
                          >
                            {overflowLabel(hiddenCount)}
                          </span>
                        ) : null}
                        <ComboboxChipsInput
                          id={inputId}
                          ref={field.ref}
                          name={field.name}
                          placeholder={chosen.length === 0 ? placeholder : ""}
                          // Ouverte, la liste masque le reste de la page aux lecteurs d'écran, `<label>`
                          // compris : le champ garde son nom par `aria-label`.
                          aria-label={label}
                          aria-invalid={!!message}
                          aria-required={required || undefined}
                          aria-describedby={
                            [hint ? hintId : null, message ? errorId : null]
                              .filter(Boolean)
                              .join(" ") || undefined
                          }
                        />
                      </>
                    )
                  }}
                </ComboboxValue>
              </ComboboxChips>
              <ComboboxContent anchor={anchor} className={contentClassName}>
                <ComboboxEmpty>{emptyText}</ComboboxEmpty>
                <ComboboxList>
                  {(option: MultiComboboxFieldOption) => (
                    <ComboboxItem
                      key={option.value}
                      value={option}
                      className={cn("gap-3", itemClassName)}
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate">{option.label}</span>
                        {option.description ? (
                          <span className="truncate text-xs text-muted-foreground">
                            {option.description}
                          </span>
                        ) : null}
                      </span>
                      {option.detail ? (
                        <span className="shrink-0 text-xs tabular-nums">
                          {option.detail}
                        </span>
                      ) : null}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>

            {hint ? (
              <p
                id={hintId}
                className={cn("text-xs text-muted-foreground", hintClassName)}
              >
                {hint}
              </p>
            ) : null}

            <FieldError
              id={errorId}
              message={message}
              className={errorClassName}
            />
          </div>
        )
      }}
    />
  )
}
