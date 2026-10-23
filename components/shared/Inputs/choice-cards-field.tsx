"use client"

import { CircleCheckIcon } from "lucide-react"
import { useId } from "react"
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"

import { FieldError } from "./field-error"
import { FieldLabel } from "./field-label"

export type ChoiceCardOption = {
  value: string
  label: string
  // Une ligne sous le titre (« Aucun stockage »).
  description?: string
  // Une icône (16 px) avant le titre : `<KeyIcon className="size-4" />`.
  icon?: React.ReactNode
}

// Nombre de colonnes à partir de `sm` ; en dessous, les cartes s'empilent.
const COLUMNS = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
} as const

export type ChoiceCardsFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  label: string
  options: ChoiceCardOption[]
  // Par défaut un identifiant généré : plusieurs formulaires peuvent cohabiter sur la page.
  id?: string
  columns?: keyof typeof COLUMNS
  // Comment la carte choisie se signale : par un rond rempli à gauche du titre (`"radio"`, défaut),
  // ou par une coche à droite du titre (`"check"`, avec l'icône de l'option).
  indicator?: "radio" | "check"
  required?: boolean
  labelClassName?: string
  requiredClassName?: string
  errorClassName?: string
  // Le cadre de chaque carte. L'état choisi se cible avec `has-[[data-checked]]:`, le focus
  // clavier avec `has-[:focus-visible]:`.
  cardClassName?: string
  titleClassName?: string
  descriptionClassName?: string
  // Le rond (16 px) de la carte, et le point qui le remplit une fois choisie : `group/card` est le
  // groupe de la carte (`group-has-[[data-checked]]/card:`).
  indicatorClassName?: string
  indicatorDotClassName?: string
  // L'icône de l'option et la coche (`indicator="check"`) : même groupe `group/card`.
  iconClassName?: string
  checkClassName?: string
}

// Un choix unique parmi quelques cartes (titre, description et rond de sélection), branché sur
// React Hook Form : libellé de groupe, message d'erreur animé. Plus parlant que `RadioGroupField`
// quand chaque choix a besoin d'une explication (« Coffre de stockage » : Pas de coffre / Sur
// demande / Avec coffre). Clavier : flèches pour changer de choix. La valeur du champ est celle de
// la carte choisie, `""` tant qu'aucune ne l'est.
//
//   <ChoiceCardsField control={form.control} name="storageType" label="Coffre de stockage"
//     options={[{ value: "none", label: "Pas de coffre", description: "Aucun stockage" }, …]} />
export function ChoiceCardsField<TValues extends FieldValues>({
  control,
  name,
  label,
  options,
  id,
  columns = 3,
  indicator = "radio",
  required,
  labelClassName,
  requiredClassName,
  errorClassName,
  cardClassName,
  titleClassName,
  descriptionClassName,
  indicatorClassName,
  indicatorDotClassName,
  iconClassName,
  checkClassName,
}: ChoiceCardsFieldProps<TValues>) {
  const generatedId = useId()
  const groupId = id ?? generatedId
  const labelId = `${groupId}-label`
  const errorId = `${groupId}-error`

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const message = fieldState.error?.message

        return (
          <div className="flex flex-col gap-2">
            <FieldLabel
              id={labelId}
              required={required}
              className={labelClassName}
              requiredClassName={requiredClassName}
            >
              {label}
            </FieldLabel>

            <RadioGroup
              id={groupId}
              name={field.name}
              value={field.value ?? ""}
              onValueChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              aria-labelledby={labelId}
              aria-required={required || undefined}
              aria-invalid={!!message}
              aria-describedby={message ? errorId : undefined}
              className={cn("grid-cols-1 gap-3", COLUMNS[columns])}
            >
              {options.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "group/card flex cursor-pointer flex-col gap-1.5 rounded-xl border px-3.5 py-3 transition-colors",
                    cardClassName
                  )}
                >
                  <span className="flex items-center gap-2">
                    {/* Le vrai bouton radio (focus, flèches, lecteur d'écran) ; le rond est dessiné
                        à côté, selon l'état de la carte. Masqué par `absolute` (pas `sr-only` : sa
                        classe `relative` l'emporterait et il garderait sa place dans la ligne). */}
                    <RadioGroupItem
                      value={option.value}
                      className="absolute size-px opacity-0"
                    />
                    {indicator === "radio" ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-4 shrink-0 place-items-center rounded-full border transition-colors",
                          indicatorClassName
                        )}
                      >
                        <span
                          className={cn(
                            "size-2 scale-0 rounded-full transition-transform duration-200",
                            indicatorDotClassName
                          )}
                        />
                      </span>
                    ) : null}
                    {option.icon ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex shrink-0 transition-colors",
                          iconClassName
                        )}
                      >
                        {option.icon}
                      </span>
                    ) : null}
                    <span
                      className={cn("text-sm font-semibold", titleClassName)}
                    >
                      {option.label}
                    </span>
                    {indicator === "check" ? (
                      <CircleCheckIcon
                        aria-hidden="true"
                        className={cn(
                          "ml-auto size-[15px] shrink-0 opacity-0 transition-opacity group-has-[[data-checked]]/card:opacity-100",
                          checkClassName
                        )}
                      />
                    ) : null}
                  </span>
                  {option.description ? (
                    <span
                      className={cn(
                        "text-xs text-muted-foreground",
                        descriptionClassName
                      )}
                    >
                      {option.description}
                    </span>
                  ) : null}
                </label>
              ))}
            </RadioGroup>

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
