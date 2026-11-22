"use client"

import { CheckIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { Fragment } from "react"

import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

type StepState = "done" | "current" | "upcoming"

// Mêmes pastilles que le stepper de l'éditeur de bien : or plein pour l'étape en cours, coche or
// pour une étape faite, contour seul pour la suivante.
const BULLET_CLASS = {
  current: "border-transparent bg-primary text-primary-foreground",
  done: "border-primary bg-primary/16 text-gold",
  upcoming: "border-foreground/12 text-muted-foreground",
} satisfies Record<StepState, string>

// Les étapes d'un formulaire de fenêtre (ajout d'un employé, d'un décorateur) : des pastilles numérotées
// reliées par un trait, **sans libellé** à l'écran (le nom de chaque étape reste lu par un lecteur d'écran).
// Les pastilles des étapes déjà atteintes (`reached`) sont des boutons : en création, on revient en arrière
// librement et on n'avance que par « Suivant », qui valide (`reached` = l'étape en cours) ; en modification,
// toutes les étapes sont atteintes et l'on va directement à l'une d'elles. L'étape courante porte
// `aria-current="step"`.
export function FormStepper({
  label,
  names,
  current,
  reached = current,
  onSelect,
}: {
  // Le nom de la navigation, pour un lecteur d'écran.
  label: string
  // Le nom de chaque étape, dans l'ordre.
  names: readonly string[]
  current: number
  // Jusqu'où l'utilisateur est allé ; avant ou égal à `current` par défaut.
  reached?: number
  onSelect: (index: number) => void
}) {
  return (
    <nav aria-label={label}>
      <ol className="flex items-center gap-3">
        {names.map((name, index) => {
          const isLink = index !== current && index <= reached
          const state: StepState =
            index < current
              ? "done"
              : index === current
                ? "current"
                : "upcoming"

          return (
            <Fragment key={name}>
              <li>
                <button
                  type="button"
                  disabled={!isLink}
                  aria-current={state === "current" ? "step" : undefined}
                  onClick={() => onSelect(index)}
                  className={cn(
                    "grid size-[26px] place-items-center rounded-full border text-[12.5px] font-semibold transition-colors duration-300 outline-none focus-visible:shadow-lux-focus disabled:cursor-default",
                    isLink && "cursor-pointer hover:bg-primary/25",
                    BULLET_CLASS[state]
                  )}
                >
                  <span className="sr-only">{name}</span>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      aria-hidden="true"
                      key={state === "done" ? "check" : "number"}
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.5 }}
                      transition={{ duration: 0.18, ease: EASE_OUT }}
                      className="grid place-items-center"
                    >
                      {state === "done" ? (
                        <CheckIcon className="size-3.5" />
                      ) : (
                        index + 1
                      )}
                    </motion.span>
                  </AnimatePresence>
                </button>
              </li>
              {index < names.length - 1 ? (
                <li
                  aria-hidden="true"
                  className={cn(
                    "h-px flex-1 transition-colors duration-300",
                    index < current ? "bg-primary/50" : "bg-foreground/12"
                  )}
                />
              ) : null}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
