"use client"

import { useWatch, type FieldValues } from "react-hook-form"

import { InputField, type InputFieldProps } from "./input-field"
import { PasswordStrength } from "./password-strength"

export type InputPasswordProps<TValues extends FieldValues> = Omit<
  InputFieldProps<TValues>,
  "type" | "transform"
> & {
  // Jauge de robustesse et règles sous le champ, pour choisir un NOUVEAU mot de passe.
  // Indicatif : ne bloque rien (cf. `PasswordStrength`).
  showStrength?: boolean
}

// Sous le champ, la jauge relit la valeur en direct : isolée dans son composant, pour que
// seul ce bloc se re-rende à chaque touche.
function WatchedStrength<TValues extends FieldValues>({
  control,
  name,
}: Pick<InputFieldProps<TValues>, "control" | "name">) {
  const value: unknown = useWatch({ control, name })
  return <PasswordStrength password={typeof value === "string" ? value : ""} />
}

// Champ mot de passe : `InputField` en `type="password"` (bouton afficher / masquer, label,
// erreur animée), plus la jauge de robustesse en option. La saisie reste libre, jamais
// « nettoyée » (pas de `trim`, pas de `transform`).
//
//   <InputPassword control={form.control} name="current" label="Mot de passe actuel" />
//   <InputPassword control={form.control} name="next" label="Nouveau mot de passe" showStrength />
//
// `autoComplete` : `new-password` avec la jauge (on choisit un mot de passe),
// `current-password` sans (on saisit celui qu'on a) ; à redéfinir pour un champ de
// confirmation (`new-password`).
export function InputPassword<TValues extends FieldValues>({
  showStrength = false,
  autoComplete = showStrength ? "new-password" : "current-password",
  ...props
}: InputPasswordProps<TValues>) {
  // Valeur par défaut en destructuration : un `undefined` explicite la retrouve aussi.
  const field = (
    <InputField {...props} autoComplete={autoComplete} type="password" />
  )
  if (!showStrength) return field

  return (
    <div className="flex flex-col gap-3">
      {field}
      <WatchedStrength control={props.control} name={props.name} />
    </div>
  )
}
