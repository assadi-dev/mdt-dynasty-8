"use client"

import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field"
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export type NumberInputProps = {
  // `null` : le champ est vide.
  value: number | null
  onValueChange: (value: number | null) => void
  onBlur?: () => void
  id?: string
  name?: string
  min?: number
  max?: number
  // Le pas des flèches du clavier et des boutons.
  step?: number
  // Le formatage affiché (séparateur de milliers, décimales…), `Intl.NumberFormat`.
  format?: Intl.NumberFormatOptions
  // La langue de lecture et d'affichage (virgule ou point décimal). Par défaut celle du navigateur ;
  // `"en-US"` pour une valeur copiée d'un autre outil au format anglais (coordonnées du jeu).
  locale?: Intl.LocalesArgument
  // Avec un point décimal imposé (`locale` anglaise) : la virgule d'un clavier français, tapée ou
  // collée (« 140,87 »), devient un point. Sans cela, Base UI la prend pour un séparateur de milliers
  // et la décimale se perd.
  acceptDecimalComma?: boolean
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  // Texte collé avant (« $ », « X ») et après (« kg ») la valeur, dans le cadre.
  prefix?: React.ReactNode
  suffix?: React.ReactNode
  // Les flèches haut / bas à droite du champ.
  steppers?: boolean
  "aria-label"?: string
  "aria-describedby"?: string
  "aria-required"?: boolean
  // Le cadre (bordure, fond, hauteur, rayon) ; `inputClassName` pour le texte saisi.
  className?: string
  inputClassName?: string
  prefixClassName?: string
  suffixClassName?: string
  stepperClassName?: string
}

// La virgule tapée devient un point. `insertText` passe par la saisie du navigateur : Base UI la
// voit comme une frappe ordinaire (curseur, sélection, annulation).
function typeDecimalPoint(event: React.KeyboardEvent<HTMLInputElement>) {
  if (event.key !== ",") return
  event.preventDefault()
  document.execCommand("insertText", false, ".")
}

// Collé : « 1265,42 » devient « 1265.42 » ; dans un texte qui a déjà un point, les virgules sont des
// séparateurs de milliers (« 1,265.42 » devient « 1265.42 »).
function pasteDecimalPoint(event: React.ClipboardEvent<HTMLInputElement>) {
  const text = event.clipboardData.getData("text")
  if (!text.includes(",")) return
  event.preventDefault()
  document.execCommand(
    "insertText",
    false,
    text.includes(".") ? text.replaceAll(",", "") : text.replace(",", ".")
  )
}

// Un champ numérique : une valeur `number | null` (jamais du texte), saisie au clavier, avec les
// flèches du clavier et, en option, deux boutons haut / bas. Base UI (`NumberField`) lit et écrit
// les nombres selon la langue (séparateur de milliers, virgule décimale) : le formulaire ne manipule
// jamais le texte. Présentationnel, sans React Hook Form : le libellé, l'erreur et la liaison au
// formulaire se posent autour (`<Controller>`).
//
//   <NumberInput value={capacity} onValueChange={setCapacity} min={1} suffix="kg" aria-label="Capacité" />
export function NumberInput({
  value,
  onValueChange,
  onBlur,
  id,
  name,
  min,
  max,
  step = 1,
  format,
  locale,
  acceptDecimalComma = false,
  placeholder,
  disabled,
  invalid,
  prefix,
  suffix,
  steppers = false,
  className,
  inputClassName,
  prefixClassName,
  suffixClassName,
  stepperClassName,
  ...aria
}: NumberInputProps) {
  return (
    <NumberFieldPrimitive.Root
      id={id}
      name={name}
      value={value}
      onValueChange={(next) => onValueChange(next)}
      min={min}
      max={max}
      step={step}
      format={format}
      locale={locale}
      disabled={disabled}
      className="w-full"
    >
      <NumberFieldPrimitive.Group
        data-invalid={invalid || undefined}
        className={cn(
          "flex h-8 items-center gap-2 rounded-lg border border-input px-2.5 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 data-[invalid]:border-destructive data-[invalid]:ring-3 data-[invalid]:ring-destructive/20",
          className
        )}
      >
        {prefix ? (
          <span
            aria-hidden="true"
            className={cn("shrink-0 text-muted-foreground", prefixClassName)}
          >
            {prefix}
          </span>
        ) : null}
        <NumberFieldPrimitive.Input
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          aria-label={aria["aria-label"]}
          aria-describedby={aria["aria-describedby"]}
          aria-required={aria["aria-required"] || undefined}
          onBlur={onBlur}
          onKeyDown={acceptDecimalComma ? typeDecimalPoint : undefined}
          onPaste={acceptDecimalComma ? pasteDecimalPoint : undefined}
          className={cn(
            "min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground",
            inputClassName
          )}
        />
        {suffix ? (
          <span
            aria-hidden="true"
            className={cn("shrink-0 text-muted-foreground", suffixClassName)}
          >
            {suffix}
          </span>
        ) : null}
        {steppers ? (
          <span className="flex shrink-0 flex-col">
            <NumberFieldPrimitive.Increment
              aria-label="Augmenter"
              className={cn(
                "grid h-3.5 w-4 place-items-center text-muted-foreground outline-none hover:text-foreground disabled:opacity-40",
                stepperClassName
              )}
            >
              <ChevronUpIcon className="size-3.5" />
            </NumberFieldPrimitive.Increment>
            <NumberFieldPrimitive.Decrement
              aria-label="Diminuer"
              className={cn(
                "grid h-3.5 w-4 place-items-center text-muted-foreground outline-none hover:text-foreground disabled:opacity-40",
                stepperClassName
              )}
            >
              <ChevronDownIcon className="size-3.5" />
            </NumberFieldPrimitive.Decrement>
          </span>
        ) : null}
      </NumberFieldPrimitive.Group>
    </NumberFieldPrimitive.Root>
  )
}
