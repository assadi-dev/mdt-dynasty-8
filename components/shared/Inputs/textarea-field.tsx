"use client"

import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import { FieldError } from "./field-error"

export type TextareaFieldProps<TValues extends FieldValues> = Omit<
  React.ComponentProps<"textarea">,
  "name" | "value" | "defaultValue" | "onChange" | "onBlur" | "ref" | "id"
> & {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  // Une ligne d'aide sous la zone, reliée à elle (comme `InputField`).
  hint?: string
  labelClassName?: string
  hintClassName?: string
  errorClassName?: string
}

// Zone de texte multiligne branchée sur React Hook Form : label, `Textarea` shadcn, message
// d'erreur animé. Même contrat qu'`InputField` : elle lit sa valeur et son erreur dans `control`
// et pose les attributs d'accessibilité. `className` s'applique à la zone de texte ; toutes les
// autres props natives d'un `<textarea>` (`rows`, `maxLength`, `placeholder`…) sont transmises.
//
//   <TextareaField control={form.control} name="description" label="Description" rows={5} />
export function TextareaField<TValues extends FieldValues>({
  control,
  name,
  label,
  id,
  hint,
  labelClassName,
  hintClassName,
  errorClassName,
  ...textareaProps
}: TextareaFieldProps<TValues>) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const errorId = `${textareaId}-error`
  const hintId = `${textareaId}-hint`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message

        return (
          <div className="flex flex-col gap-2">
            <Label htmlFor={textareaId} className={labelClassName}>
              {label}
            </Label>

            <Textarea
              {...textareaProps}
              id={textareaId}
              name={field.name}
              ref={field.ref}
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              aria-invalid={!!message}
              aria-describedby={
                [hint ? hintId : null, message ? errorId : null]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
            />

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
