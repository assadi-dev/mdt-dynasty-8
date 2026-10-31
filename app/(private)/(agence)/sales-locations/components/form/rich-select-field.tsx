"use client"

import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { FieldError } from "@/components/shared/Inputs/field-error"
import { FieldLabel } from "@/components/shared/Inputs/field-label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

export type RichSelectOption = {
  value: string
  // Le nom du choix, pour le clavier (recherche à la frappe) et les technologies d'assistance.
  label: string
  // Ce que la liste et le champ montrent à la place du texte : une pastille, un nom suivi de ses badges…
  content: React.ReactNode
}

export type RichSelectFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  options: RichSelectOption[]
  id?: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
  // Une ligne d'aide sous le champ, reliée au champ.
  hint?: React.ReactNode
  // Appelée après chaque choix (l'étape 2 en tire le prix du bien).
  onValueChange?: (value: string) => void
  labelClassName?: string
  requiredClassName?: string
  errorClassName?: string
  triggerClassName?: string
  contentClassName?: string
}

// Comme `SelectField`, mais chaque choix est un contenu libre (`content`) : la pastille d'un statut, le nom d'un
// type de transaction suivi de « Location » et de « + 10 % ». La valeur du champ est celle du choix, `""` tant
// qu'aucun ne l'est. Le champ montre le contenu du choix, pas son texte.
export function RichSelectField<TValues extends FieldValues>({
  control,
  name,
  label,
  options,
  id,
  placeholder,
  disabled,
  required,
  hint,
  onValueChange,
  labelClassName,
  requiredClassName,
  errorClassName,
  triggerClassName,
  contentClassName,
}: RichSelectFieldProps<TValues>) {
  const generatedId = useId()
  const triggerId = id ?? generatedId
  const errorId = `${triggerId}-error`
  const hintId = `${triggerId}-hint`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message
        const selected = options.find(({ value }) => value === field.value)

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
              items={options}
              value={selected ? selected.value : null}
              disabled={disabled}
              onValueChange={(next) => {
                const value = next ?? ""
                field.onChange(value)
                onValueChange?.(value)
              }}
              onOpenChange={(open) => {
                if (!open) field.onBlur()
              }}
            >
              <SelectTrigger
                id={triggerId}
                name={field.name}
                aria-invalid={!!message}
                aria-required={required || undefined}
                aria-describedby={
                  [hint ? hintId : null, message ? errorId : null]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                className={cn("w-full", triggerClassName)}
              >
                <SelectValue>
                  {selected ? (
                    selected.content
                  ) : (
                    <span className="font-normal text-lux-text-dim">
                      {placeholder}
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent
                alignItemWithTrigger={false}
                align="start"
                className={contentClassName}
              >
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.content}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hint ? (
              <p
                id={hintId}
                className="text-[11px] leading-[13px] text-lux-muted"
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
