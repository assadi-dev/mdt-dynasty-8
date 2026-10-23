"use client"

import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

import { FieldError } from "./field-error"
import { FieldLabel } from "./field-label"

export type SelectFieldOption = { value: string; label: string }

export type SelectFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  options: SelectFieldOption[]
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  // Affiché tant que rien n'est choisi.
  placeholder?: string
  // Champ facultatif : ajoute ce choix en tête de liste (« Aucune »). Le choisir remet la valeur
  // du champ à `""`, comme un champ jamais renseigné.
  emptyLabel?: string
  disabled?: boolean
  // Champ obligatoire : un astérisque suit le libellé et `aria-required` le dit au bouton.
  required?: boolean
  labelClassName?: string
  requiredClassName?: string
  errorClassName?: string
  triggerClassName?: string
  // La liste est rendue dans un portail, hors du thème de la page : y poser la classe de thème
  // (ex. `theme-lux`).
  contentClassName?: string
}

// Valeur interne du choix « vide » : Base UI ne distingue pas `""` d'une absence de valeur.
const NONE = "__none__"

// Liste déroulante branchée sur React Hook Form : label, sélecteur shadcn (Base UI), message
// d'erreur animé. La valeur du champ est celle de l'option choisie, `""` (ou `undefined`) tant
// qu'aucune ne l'est : celle d'un identifiant de type, de catégorie…
//
//   <SelectField control={form.control} name="typeId" label="Type de bien"
//     placeholder="Choisir un type" options={types} />
//
// Le libellé est lié au bouton (`htmlFor`) : cliquer dessus le focalise. Pour la liste d'une
// barre d'outils (icône, sans RHF), voir `MenuSelect`.
export function SelectField<TValues extends FieldValues>({
  control,
  name,
  label,
  options,
  id,
  placeholder,
  emptyLabel,
  disabled,
  required,
  labelClassName,
  requiredClassName,
  errorClassName,
  triggerClassName,
  contentClassName,
}: SelectFieldProps<TValues>) {
  const generatedId = useId()
  const triggerId = id ?? generatedId
  const errorId = `${triggerId}-error`
  const items = emptyLabel
    ? [{ value: NONE, label: emptyLabel }, ...options]
    : options

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message
        // `null` : rien de choisi, Base UI affiche le `placeholder`.
        const value: string | null = field.value
          ? field.value
          : emptyLabel
            ? NONE
            : null

        return (
          <div className="flex flex-col gap-2">
            <FieldLabel
              htmlFor={triggerId}
              required={required}
              className={labelClassName}
              requiredClassName={requiredClassName}
            >
              {label}
            </FieldLabel>

            <Select
              items={items}
              value={value}
              disabled={disabled}
              onValueChange={(next) =>
                field.onChange(next === null || next === NONE ? "" : next)
              }
              onOpenChange={(open) => {
                if (!open) field.onBlur()
              }}
            >
              <SelectTrigger
                id={triggerId}
                name={field.name}
                aria-invalid={!!message}
                aria-required={required || undefined}
                aria-describedby={message ? errorId : undefined}
                className={cn("w-full", triggerClassName)}
              >
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
              <SelectContent
                alignItemWithTrigger={false}
                align="start"
                className={contentClassName}
              >
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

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
