"use client"

import { CheckIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { Fragment } from "react"

import { EMPLOYEE } from "@/constants/employee"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

type StepState = "done" | "current" | "upcoming"

// Mêmes pastilles que le stepper de l'éditeur de bien : or plein pour l'étape en cours, coche or
// pour une étape faite, contour seul pour la suivante.
const BULLET_CLASS = {
  current: "border-transparent bg-lux-gold text-lux-ink",
  done: "border-lux-gold bg-lux-gold/16 text-lux-gold",
  upcoming: "border-lux-cream/12 text-lux-muted",
} satisfies Record<StepState, string>

// Les étapes du formulaire d'ajout : des pastilles numérotées reliées par un trait, **sans
// libellé** à l'écran (le nom de chaque étape reste lu par un lecteur d'écran). Une étape déjà
// faite est un bouton qui y revient ; on n'avance que par « Suivant », qui valide.
export function EmployeeFormStepper({
  current,
  onBack,
}: {
  current: number
  // Revenir à une étape précédente.
  onBack: (index: number) => void
}) {
  const names = EMPLOYEE.form.steps.names

  return (
    <nav aria-label={EMPLOYEE.form.steps.label}>
      <ol className="flex items-center gap-3">
        {names.map((name, index) => {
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
                  disabled={state !== "done"}
                  aria-current={state === "current" ? "step" : undefined}
                  onClick={() => onBack(index)}
                  className={cn(
                    "grid size-[26px] place-items-center rounded-full border text-[12.5px] font-semibold transition-colors duration-300 outline-none focus-visible:shadow-lux-focus disabled:cursor-default",
                    state === "done" && "cursor-pointer hover:bg-lux-gold/25",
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
                    index < current ? "bg-lux-gold/50" : "bg-lux-cream/12"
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
