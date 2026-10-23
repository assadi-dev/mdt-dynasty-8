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
import { cn } from "@/lib/utils"

import { FieldError } from "./field-error"
import { FieldLabel } from "./field-label"

export type InputFieldProps<TValues extends FieldValues> = Omit<
  React.ComponentProps<"input">,
  // `prefix` : l'attribut RDFa d'un `<input>` (une chaîne), remplacé plus bas par un élément.
  | "name"
  | "value"
  | "defaultValue"
  | "onChange"
  | "onBlur"
  | "ref"
  | "id"
  | "prefix"
> & {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  // Champ obligatoire : un astérisque suit le libellé et `aria-required` le dit au champ. La
  // validation reste celle du schéma (`noValidate`) ; ceci n'est qu'un repère.
  required?: boolean
  // Une ligne d'aide sous le champ (« Phrase courte qui résume le bien »), reliée au champ.
  hint?: string
  // À droite du libellé : le compteur d'un texte limité (« 39 / 50 »), par exemple.
  labelAddon?: React.ReactNode
  // Une icône décorative dans le champ, à gauche (`<MapPinIcon className="size-[15px]" />`) ; sa
  // couleur se règle sur l'élément.
  icon?: React.ReactNode
  // Dans le champ, à gauche (après l'icône, s'il y en a une) : un préfixe verrouillé (« 555- » devant un
  // numéro). Il peut être interactif ; l'appelant réserve sa place avec un `pl-*` dans `className` (avec un
  // préfixe, le `pl-8.75` de l'icône n'est plus posé : il serait trop court).
  prefix?: React.ReactNode
  // Dans le champ, à droite : un suffixe (le domaine d'un identifiant) ou des boutons (copier). Il
  // peut être interactif ; l'appelant réserve sa place avec un `pr-*` dans `className`.
  suffix?: React.ReactNode
  labelClassName?: string
  requiredClassName?: string
  hintClassName?: string
  errorClassName?: string
  // Réécrit la saisie au fil de l'eau (ex. forcer les minuscules) : le champ affiche et
  // enregistre la valeur transformée, collage compris. Pensé pour une transformation qui
  // garde la longueur du texte (casse…) : le curseur reste où il était.
  transform?: (value: string) => string
}

// Champ complet branché sur React Hook Form : label, input, message d'erreur animé.
// Il lit sa valeur et son erreur dans `control` (aucun `register` à étaler) et pose les
// attributs d'accessibilité (`htmlFor`, `aria-invalid`, `aria-describedby`).
// `type="password"` ajoute le bouton afficher / masquer (pour un mot de passe, préférer
// `InputPassword`, qui l'enrobe). `transform` réécrit la saisie.
// `className` s'applique à l'input ; toutes les autres props natives d'un `<input>` sont
// transmises.
//
//   <InputField control={form.control} name="email" label="Email" type="email" />
//
// `Controller` plutôt que `useController` : le `field` de ce dernier embarque un `ref` que
// la règle `react-hooks/refs` prend pour un accès à une ref pendant le rendu.
export function InputField<TValues extends FieldValues>({
  control,
  name,
  label,
  id,
  type = "text",
  required,
  hint,
  labelAddon,
  icon,
  prefix,
  suffix,
  className,
  labelClassName,
  requiredClassName,
  hintClassName,
  errorClassName,
  transform,
  ...inputProps
}: InputFieldProps<TValues>) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  // Nombre de clics sur l'œil : impair = mot de passe affiché. Sert aussi de `key` à
  // l'icône pour rejouer son fondu à chaque clic (et pas au premier rendu).
  const [toggleCount, setToggleCount] = useState(0)
  const revealed = toggleCount % 2 === 1
  const isPassword = type === "password"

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
              addon={labelAddon}
              className={labelClassName}
              requiredClassName={requiredClassName}
            >
              {label}
            </FieldLabel>

            <div className="relative">
              {icon ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3 flex items-center"
                >
                  {icon}
                </span>
              ) : null}
              <Input
                {...inputProps}
                id={inputId}
                name={field.name}
                ref={field.ref}
                value={field.value ?? ""}
                onChange={(event) => {
                  if (!transform) return field.onChange(event)
                  const input = event.currentTarget
                  const next = transform(input.value)
                  if (next !== input.value) {
                    // On corrige le DOM avant que React ne le fasse : réécrit après coup,
                    // il renverrait le curseur en fin de champ à chaque lettre corrigée.
                    const { selectionStart, selectionEnd } = input
                    input.value = next
                    try {
                      if (selectionStart !== null && selectionEnd !== null) {
                        input.setSelectionRange(selectionStart, selectionEnd)
                      }
                    } catch {
                      // Types sans sélection (`email`, `number`) : le curseur passe en fin.
                    }
                  }
                  field.onChange(next)
                }}
                onBlur={field.onBlur}
                type={isPassword && revealed ? "text" : type}
                aria-invalid={!!message}
                aria-required={required || undefined}
                aria-describedby={
                  [hint ? hintId : null, message ? errorId : null]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                // `className` d'abord : `pr-11` / `pl-8.75` doivent passer après un éventuel `px-*`.
                // L'icône (15 px) est à 12 px du bord, le texte à 8 px d'elle.
                className={cn(
                  className,
                  isPassword && "pr-11",
                  icon && !prefix && "pl-8.75"
                )}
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
                  onClick={() => setToggleCount((count) => count + 1)}
                  // Bouton immobile ; seule l'icône s'anime (fondu, ci-dessous). Deux
                  // pièges de `Button` neutralisés :
                  //  - `active:translate-y-px` remplace tout `translate` à l'appui : un
                  //    centrage en `-translate-y-1/2` ferait glisser le bouton d'environ
                  //    15 px pendant le clic. On centre donc avec `inset-y-0 my-auto` et on
                  //    annule le décalage d'appui ;
                  //  - la variante `ghost` fait apparaître un fond au survol
                  //    (`dark:hover:bg-muted/50`, actif aussi sous `.theme-lux`) que
                  //    `transition-all` anime en 150 ms : la couleur change d'un coup.
                  className="absolute inset-y-0 right-1.5 my-auto text-muted-foreground transition-none hover:bg-transparent hover:text-foreground active:not-aria-[haspopup]:translate-y-0 dark:hover:bg-transparent"
                >
                  <span
                    key={toggleCount}
                    className={cn(
                      "flex",
                      toggleCount > 0 && "animate-in duration-200 fade-in"
                    )}
                  >
                    {revealed ? <EyeOffIcon /> : <EyeIcon />}
                  </span>
                </Button>
              )}
              {prefix ? (
                <span
                  className={cn(
                    "absolute inset-y-0 flex items-center gap-1",
                    // Là où commencerait le texte saisi : après l'icône (15 px, à 12 px du bord, puis
                    // 8 px d'espace : `pl-8.75`), ou à 12 px du bord sans icône.
                    icon ? "left-8.75" : "left-3"
                  )}
                >
                  {prefix}
                </span>
              ) : null}
              {suffix ? (
                <span className="absolute inset-y-0 right-1.5 flex items-center gap-1">
                  {suffix}
                </span>
              ) : null}
            </div>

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
