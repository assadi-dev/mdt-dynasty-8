"use client"

import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { FieldError } from "@/components/shared/Inputs/field-error"
import { FieldLabel } from "@/components/shared/Inputs/field-label"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { InputGroupAddon } from "@/components/ui/input-group"
import { cn } from "@/lib/utils"

export type RemoteComboboxFieldProps<TValues extends FieldValues, TItem> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  // Les résultats de la dernière recherche (déjà filtrés par le serveur) et l'élément choisi, en entier :
  // le choix reste affiché quand une nouvelle recherche ne le contient plus.
  items: readonly TItem[]
  selected: TItem | null
  onSelect: (item: TItem | null) => void
  // Le texte tapé, à chaque frappe ; une chaîne vide quand la liste se rouvre (choix fait, champ vidé…).
  onSearch: (text: string) => void
  getValue: (item: TItem) => string
  getLabel: (item: TItem) => string
  // Le contenu d'une ligne de la liste, après le nom du choix.
  renderItem: (item: TItem) => React.ReactNode
  // Dans le champ, avant le texte, une fois un choix fait (l'avatar du client…).
  renderLeading?: (item: TItem) => React.ReactNode
  placeholder?: string
  emptyText: string
  errorText: string
  isPending?: boolean
  isError?: boolean
  id?: string
  disabled?: boolean
  required?: boolean
  // Une ligne sous le champ, reliée au champ (le téléphone du client choisi).
  hint?: React.ReactNode
  labelClassName?: string
  requiredClassName?: string
  errorClassName?: string
  inputClassName?: string
  itemClassName?: string
  contentClassName?: string
}

// Liste déroulante avec recherche **côté serveur**, branchée sur React Hook Form : le champ de saisie envoie
// ce que l'on tape (`onSearch`, à temporiser par l'appelant) et la liste montre les résultats reçus, sans
// les refiltrer (`filter={null}`). `ComboboxField` filtre une liste déjà chargée ; celle-ci sert quand la
// liste est trop longue pour l'être (les clients et les biens de l'agence). La valeur du champ est
// l'identifiant du choix, `""` tant que rien n'est choisi. Taper puis quitter le champ sans choisir revient au
// choix précédent.
export function RemoteComboboxField<TValues extends FieldValues, TItem>({
  control,
  name,
  label,
  items,
  selected,
  onSelect,
  onSearch,
  getValue,
  getLabel,
  renderItem,
  renderLeading,
  placeholder,
  emptyText,
  errorText,
  isPending,
  isError,
  id,
  disabled,
  required,
  hint,
  labelClassName,
  requiredClassName,
  errorClassName,
  inputClassName,
  itemClassName,
  contentClassName,
}: RemoteComboboxFieldProps<TValues, TItem>) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message

        return (
          <div className="flex flex-col gap-2">
            <FieldLabel
              htmlFor={inputId}
              required={required}
              className={labelClassName}
              requiredClassName={requiredClassName}
            >
              {label}
            </FieldLabel>

            <Combobox
              items={items}
              // Le serveur filtre déjà : Base UI ne refiltre pas.
              filter={null}
              value={selected}
              disabled={disabled}
              itemToStringLabel={getLabel}
              isItemEqualToValue={(item, value) =>
                getValue(item) === getValue(value)
              }
              onValueChange={(next) => {
                field.onChange(next ? getValue(next) : "")
                onSelect(next ?? null)
              }}
              onInputValueChange={(text, details) =>
                onSearch(details.reason === "input-change" ? text : "")
              }
              onOpenChange={(open) => {
                if (!open) field.onBlur()
              }}
            >
              <ComboboxInput
                id={inputId}
                ref={field.ref}
                name={field.name}
                placeholder={placeholder}
                // Ouverte, la liste masque le reste de la page aux lecteurs d'écran, `<label>` compris :
                // le champ garde son nom par `aria-label`.
                aria-label={label}
                disabled={disabled}
                aria-invalid={!!message}
                aria-required={required || undefined}
                aria-describedby={
                  [hint ? hintId : null, message ? errorId : null]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                className={inputClassName}
              >
                {selected && renderLeading ? (
                  <InputGroupAddon align="inline-start">
                    {renderLeading(selected)}
                  </InputGroupAddon>
                ) : null}
              </ComboboxInput>
              <ComboboxContent className={contentClassName}>
                {isError ? (
                  <p
                    role="alert"
                    className="px-3 py-4 text-center text-[13px] text-danger-text"
                  >
                    {errorText}
                  </p>
                ) : (
                  <ComboboxEmpty>
                    {isPending ? (
                      <span className="flex items-center justify-center gap-2">
                        <LoaderSpinner />
                      </span>
                    ) : (
                      emptyText
                    )}
                  </ComboboxEmpty>
                )}
                <ComboboxList>
                  {(item: TItem) => (
                    <ComboboxItem
                      key={getValue(item)}
                      value={item}
                      className={cn("gap-2.5", itemClassName)}
                    >
                      {renderItem(item)}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>

            {hint ? (
              <p
                id={hintId}
                className="text-[11px] leading-[13px] text-muted-foreground"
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
