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
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

import { FieldError } from "./field-error"
import { FieldLabel } from "./field-label"

export type ComboboxFieldOption = { value: string; label: string }

export type ComboboxFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  options: ComboboxFieldOption[]
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  // Affiché dans le champ tant que rien n'est choisi.
  placeholder?: string
  // Affiché dans la liste quand la recherche ne trouve rien.
  emptyText: string
  // Champ facultatif : une croix efface le choix, la valeur du champ revient à `""`.
  clearable?: boolean
  disabled?: boolean
  // Champ obligatoire : un astérisque suit le libellé et `aria-required` le dit au champ.
  required?: boolean
  labelClassName?: string
  requiredClassName?: string
  errorClassName?: string
  // Le cadre du champ (hauteur, bordure, fond, halo de focus) : c'est le `InputGroup` qui porte le
  // champ de saisie, son chevron et la croix. Le texte saisi se règle par `*:data-[slot=input-group-control]:`.
  inputClassName?: string
  // La liste est rendue dans un portail, hors du thème de la page : y poser la classe de thème
  // (ex. `theme-lux`).
  contentClassName?: string
}

// Liste déroulante avec recherche (shadcn `Combobox`, Base UI), branchée sur React Hook Form :
// label, champ de saisie qui filtre la liste au fil de la frappe, message d'erreur animé. À
// préférer à `SelectField` quand la liste est longue ou que l'on sait ce que l'on cherche (types et
// catégories de biens). La valeur du champ est celle de l'option choisie, `""` (ou `undefined`)
// tant qu'aucune ne l'est. Clavier : flèches pour parcourir, Entrée pour choisir, Échap pour fermer.
// Taper puis quitter le champ sans choisir revient au choix précédent : la valeur ne change que
// par un choix dans la liste.
//
//   <ComboboxField control={form.control} name="typeId" label="Type de propriété" required
//     placeholder="Choisir un type" emptyText="Aucun résultat" options={types} />
export function ComboboxField<TValues extends FieldValues>({
  control,
  name,
  label,
  options,
  id,
  placeholder,
  emptyText,
  clearable = false,
  disabled,
  required,
  labelClassName,
  requiredClassName,
  errorClassName,
  inputClassName,
  contentClassName,
}: ComboboxFieldProps<TValues>) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message
        // `null` : rien de choisi, le champ montre son `placeholder`.
        const selected =
          options.find((option) => option.value === field.value) ?? null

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
              items={options}
              value={selected}
              disabled={disabled}
              // Les options sont reconstruites à chaque rendu : on compare les valeurs, pas les
              // références.
              isItemEqualToValue={(item, value) => item.value === value.value}
              onValueChange={(next) => field.onChange(next?.value ?? "")}
              onOpenChange={(open) => {
                if (!open) field.onBlur()
              }}
            >
              <ComboboxInput
                id={inputId}
                ref={field.ref}
                name={field.name}
                placeholder={placeholder}
                // Ouverte, la liste masque le reste de la page aux lecteurs d'écran, `<label>`
                // compris : le champ garde son nom par `aria-label`, pas seulement par le libellé.
                aria-label={label}
                showClear={clearable}
                disabled={disabled}
                aria-invalid={!!message}
                aria-required={required || undefined}
                aria-describedby={message ? errorId : undefined}
                className={inputClassName}
              />
              <ComboboxContent className={contentClassName}>
                <ComboboxEmpty>{emptyText}</ComboboxEmpty>
                <ComboboxList>
                  {(option: ComboboxFieldOption) => (
                    <ComboboxItem key={option.value} value={option}>
                      {option.label}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>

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
