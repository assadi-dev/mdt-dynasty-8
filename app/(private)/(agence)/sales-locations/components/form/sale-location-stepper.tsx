"use client"

import { CheckIcon } from "lucide-react"
import { Fragment } from "react"

import { SALE_LOCATION } from "@/constants/sale-location"
import { cn } from "@/lib/utils"

import { SALE_LOCATION_STEPS } from "../../types/sale-location-step"

type StepState = "done" | "current" | "upcoming"

const BULLET_CLASS = {
  // En cours : or plein, chiffre `lux-ink`.
  current: "border-transparent bg-lux-gold text-lux-ink",
  // Faite : fond or pâle, contour et coche or.
  done: "border-lux-gold/50 bg-lux-gold/16 text-lux-gold",
  // À venir : grise.
  upcoming: "border-lux-cream/12 bg-lux-cream/8 text-lux-muted",
} satisfies Record<StepState, string>

// La barre d'étapes de la fenêtre d'ajout (maquette `DKaWZ`) : trois pastilles numérotées de 22 px reliées par
// un trait. L'étape en cours est pleine or et son libellé en 600 ; une étape faite a une coche sur fond or
// pâle ; une étape à venir est grise. Les pastilles des étapes déjà atteintes (`reached`) sont des boutons :
// on revient en arrière librement, on ne saute pas en avant. L'étape courante porte `aria-current="step"`.
// Sous `sm`, les pastilles seules (le nom de l'étape est dans le sous-titre de la fenêtre) ; le nom reste lu
// par un lecteur d'écran.
export function SaleLocationStepper({
  current,
  reached,
  onSelect,
}: {
  current: number
  reached: number
  onSelect: (index: number) => void
}) {
  return (
    <nav aria-label={SALE_LOCATION.form.stepsLabel}>
      <ol className="flex items-center gap-3">
        {SALE_LOCATION_STEPS.map((step, index) => {
          const state: StepState =
            index < current
              ? "done"
              : index === current
                ? "current"
                : "upcoming"
          const isLink = index !== current && index <= reached

          return (
            <Fragment key={step.id}>
              <li>
                <button
                  type="button"
                  disabled={!isLink}
                  aria-current={state === "current" ? "step" : undefined}
                  onClick={() => onSelect(index)}
                  className={cn(
                    "flex items-center gap-2 rounded-full text-[12.5px] whitespace-nowrap outline-none focus-visible:shadow-lux-focus",
                    state === "current"
                      ? "font-semibold text-lux-cream"
                      : "font-medium text-lux-muted",
                    isLink && "cursor-pointer hover:text-lux-cream",
                    "transition-colors duration-300 disabled:cursor-default"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-[22px] shrink-0 place-items-center rounded-full border text-[11.5px] font-semibold transition-colors duration-300",
                      BULLET_CLASS[state]
                    )}
                  >
                    {state === "done" ? (
                      <CheckIcon aria-hidden="true" className="size-3" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span className="sr-only sm:not-sr-only">
                    {SALE_LOCATION.form.steps[step.id]}
                  </span>
                </button>
              </li>
              {index < SALE_LOCATION_STEPS.length - 1 ? (
                <li
                  aria-hidden="true"
                  className="h-px min-w-3 flex-1 bg-lux-cream/12"
                />
              ) : null}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
