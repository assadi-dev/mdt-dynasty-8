"use client"

import { CheckIcon } from "lucide-react"
import { Fragment } from "react"

import { TRANSACTION } from "@/constants/transaction"
import { cn } from "@/lib/utils"

import { TRANSACTION_STEPS } from "../../types/transaction-step"

type StepState = "done" | "current" | "upcoming"

const BULLET_CLASS = {
  // En cours : or plein, chiffre `lux-ink`.
  current: "border-transparent bg-primary text-primary-foreground",
  // Faite : fond or pâle, contour et coche or.
  done: "border-line bg-tint/16 text-gold",
  // À venir : grise.
  upcoming: "border-foreground/12 bg-foreground/8 text-muted-foreground",
} satisfies Record<StepState, string>

// La barre d'étapes de la fenêtre d'ajout et de modification (maquette `DKaWZ`) : trois pastilles numérotées de 22 px reliées par
// un trait. L'étape en cours est pleine or et son libellé en 600 ; une étape faite a une coche sur fond or
// pâle ; une étape à venir est grise. Les pastilles des étapes déjà atteintes (`reached`) sont des boutons :
// on revient en arrière librement, on ne saute pas en avant. L'étape courante porte `aria-current="step"`.
// Sous `sm`, les pastilles seules (le nom de l'étape est dans le sous-titre de la fenêtre) ; le nom reste lu
// par un lecteur d'écran.
export function TransactionStepper({
  current,
  reached,
  onSelect,
}: {
  current: number
  reached: number
  onSelect: (index: number) => void
}) {
  return (
    <nav aria-label={TRANSACTION.form.stepsLabel}>
      <ol className="flex items-center gap-3">
        {TRANSACTION_STEPS.map((step, index) => {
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
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground",
                    isLink && "cursor-pointer hover:text-foreground",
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
                    {TRANSACTION.form.steps[step.id]}
                  </span>
                </button>
              </li>
              {index < TRANSACTION_STEPS.length - 1 ? (
                <li
                  aria-hidden="true"
                  className="h-px min-w-3 flex-1 bg-foreground/12"
                />
              ) : null}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
