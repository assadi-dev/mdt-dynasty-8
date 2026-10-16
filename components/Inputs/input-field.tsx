"use client"

import { EyeIcon, EyeOffIcon } from "lucide-react"
import { useId, useState } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

import { FieldError } from "./field-error"

type InputFieldProps<TValues extends FieldValues> = Omit<
  React.ComponentProps<"input">,
  "name" | "value" | "defaultValue" | "onChange" | "onBlur" | "ref" | "id"
> & {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  labelClassName?: string
  errorClassName?: string
}

// Champ complet branché sur React Hook Form : label, input, message d'erreur animé.
// Il lit sa valeur et son erreur dans `control` (aucun `register` à étaler) et pose les
// attributs d'accessibilité (`htmlFor`, `aria-invalid`, `aria-describedby`).
// `type="password"` ajoute le bouton afficher / masquer. `className` s'applique à l'input ;
// toutes les autres props natives d'un `<input>` sont transmises.
//
//   <InputField control={form.control} name="email" label="Email" type="email" />
//   <InputField control={form.control} name="password" label="Mot de passe" type="password" />
//
// `Controller` plutôt que `useController` : le `field` de ce dernier embarque un `ref` que
// la règle `react-hooks/refs` prend pour un accès à une ref pendant le rendu.
export function InputField<TValues extends FieldValues>({
  control,
  name,
  label,
  id,
  type = "text",
  className,
  labelClassName,
  errorClassName,
  ...inputProps
}: InputFieldProps<TValues>) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  const [revealed, setRevealed] = useState(false)
  const isPassword = type === "password"

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message

        return (
          <div className="flex flex-col gap-2">
            <Label htmlFor={inputId} className={labelClassName}>
              {label}
            </Label>

            <div className="relative">
              <Input
                {...inputProps}
                id={inputId}
                name={field.name}
                ref={field.ref}
                value={field.value ?? ""}
                onChange={field.onChange}
                onBlur={field.onBlur}
                type={isPassword && revealed ? "text" : type}
                aria-invalid={!!message}
                aria-describedby={message ? errorId : undefined}
                // `className` d'abord : `pr-11` doit passer après un éventuel `px-*`.
                className={cn(className, isPassword && "pr-11")}
              />
              {isPassword && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={
                    revealed
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                  aria-pressed={revealed}
                  onClick={() => setRevealed((visible) => !visible)}
                  // Aucune transition : la variante `ghost` fait apparaître un fond au
                  // survol (`dark:hover:bg-muted/50`, actif aussi sous `.theme-lux`) et
                  // `transition-all` l'anime en 150 ms. Le survol change la couleur d'un coup.
                  className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground transition-none hover:bg-transparent hover:text-foreground dark:hover:bg-transparent"
                >
                  {revealed ? <EyeOffIcon /> : <EyeIcon />}
                </Button>
              )}
            </div>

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
