"use client"

import { InputField, type InputFieldProps } from "./input-field"
import type { FieldValues } from "react-hook-form"

const toLowerCase = (value: string) => value.toLowerCase()

// Champ email : `InputField` avec les minuscules forcées à la saisie (frappe, collage,
// remplissage automatique) et les réglages d'un champ d'adresse (clavier email, pas de
// majuscule automatique, pas de correcteur). La valeur enregistrée est déjà en minuscules ;
// le schéma Zod normalise quand même, par défense.
//
//   <EmailField control={form.control} name="email" label="Email" />
//
// `type="text"` volontairement : un `<input type="email">` n'expose pas la position du
// curseur, que l'on restaure après avoir corrigé la casse. Le clavier email reste proposé
// sur mobile grâce à `inputMode`. Les valeurs par défaut (`autoComplete`…) se redéfinissent.
export function EmailField<TValues extends FieldValues>({
  inputMode = "email",
  autoComplete = "email",
  autoCapitalize = "none",
  spellCheck = false,
  ...props
}: Omit<InputFieldProps<TValues>, "type" | "transform">) {
  // Valeurs par défaut en destructuration : un `undefined` explicite les retrouve aussi.
  return (
    <InputField
      {...props}
      inputMode={inputMode}
      autoComplete={autoComplete}
      autoCapitalize={autoCapitalize}
      spellCheck={spellCheck}
      type="text"
      transform={toLowerCase}
    />
  )
}
