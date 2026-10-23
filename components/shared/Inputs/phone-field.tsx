"use client"

import type { FieldValues } from "react-hook-form"

import { PHONE_PREFIX, normalizePhoneSuffix } from "@/lib/phone"
import { cn } from "@/lib/utils"

import { InputField, type InputFieldProps } from "./input-field"

// Largeur à réserver à gauche des chiffres : jusqu'au début du préfixe (35 px avec l'icône, 12 px sans),
// le préfixe lui-même (« 555- » en 14 px) et 2 px pour qu'il se lise d'un seul tenant avec le numéro.
const PADDING_WITH_ICON = "pl-[69px]"
const PADDING_WITHOUT_ICON = "pl-[46px]"

// Champ de téléphone à préfixe verrouillé : « 555- » est écrit dans le champ, on ne saisit que ce qui suit
// (des chiffres seulement, sans limite de nombre ; un numéro entier collé, « 555-1728 », perd son préfixe).
// Le champ garde ces chiffres, pas le numéro entier : c'est le formulaire qui le complète en « 555-1728 »
// à l'envoi (`toPhone`, `lib/phone.ts`), et son schéma qui valide (`phoneSuffixSchema`). Même API
// qu'`InputField` ; `prefixClassName` habille le texte du préfixe
// (le composant reste neutre, comme `InputField`, qui reçoit son thème de l'appelant). Le préfixe n'a pas de
// fond : du texte atténué (`text-muted-foreground`) de la taille des chiffres.
//
//   <PhoneField control={form.control} name="phone" label="N° Téléphone" icon={<PhoneIcon />} />
export function PhoneField<TValues extends FieldValues>({
  className,
  prefixClassName,
  placeholder = "0000",
  ...props
}: Omit<
  InputFieldProps<TValues>,
  "type" | "inputMode" | "transform" | "prefix" | "autoComplete" | "maxLength"
> & {
  prefixClassName?: string
}) {
  return (
    <InputField
      {...props}
      // Pas de `maxLength` : aucune limite à la frappe, et le navigateur couperait un numéro entier collé
      // (« 555-1728 ») avant que le préfixe n'en soit retiré.
      type="tel"
      inputMode="numeric"
      autoComplete="off"
      placeholder={placeholder}
      transform={normalizePhoneSuffix}
      prefix={
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none text-sm text-muted-foreground select-none",
            prefixClassName
          )}
        >
          {PHONE_PREFIX}-
        </span>
      }
      className={cn(
        className,
        props.icon ? PADDING_WITH_ICON : PADDING_WITHOUT_ICON
      )}
    />
  )
}
