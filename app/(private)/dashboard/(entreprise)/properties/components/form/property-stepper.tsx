"use client"

import { CheckIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { Fragment } from "react"

import { PROPERTY } from "@/constants/property"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

import { toStepLabel } from "../../services/properties.utils"
import { PROPERTY_STEPS } from "../../types/property-step"

type StepState = "done" | "current" | "upcoming"

const BULLET_CLASS = {
  // En cours : or plein, numéro `lux-ink`.
  current: "border-transparent bg-primary text-primary-foreground",
  // Fait : fond or discret, contour et coche or.
  done: "border-primary-edge bg-tint/16 text-gold",
  // À venir : contour seul, numéro `lux-muted`.
  upcoming: "border-foreground/12 text-muted-foreground",
} satisfies Record<StepState, string>

// La pastille : le numéro, ou la coche d'une étape faite. Le contenu se remplace par un fondu
// avec un léger zoom (le numéro devient coche quand on avance), les couleurs en 300 ms.
function Bullet({ state, number }: { state: StepState; number: number }) {
  return (
    <span
      className={cn(
        "grid size-[26px] shrink-0 place-items-center rounded-full border text-[12.5px] font-semibold transition-colors duration-300",
        BULLET_CLASS[state]
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={state === "done" ? "check" : "number"}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          className="grid place-items-center"
        >
          {state === "done" ? <CheckIcon className="size-3.5" /> : number}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

// Le stepper de l'éditeur de bien (maquette « BO Ajouter un bien V4 », `Stepper`) : quatre
// pastilles reliées par un trait, dans un cadre `lux-surface-1`. Les pastilles des étapes déjà
// atteintes (`reached`) sont des boutons : on revient en arrière librement, on ne saute pas en
// avant. L'étape courante porte `aria-current="step"`.
export function PropertyStepper({
  current,
  reached,
  onSelect,
}: {
  current: number
  reached: number
  onSelect: (index: number) => void
}) {
  return (
    <nav aria-label={PROPERTY.editor.stepsLabel}>
      <ol className="flex items-center gap-3.5 rounded-[14px] border border-foreground/12 bg-card px-5.5 py-3.5">
        {PROPERTY_STEPS.map((step, index) => {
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
                    "flex items-center gap-2.5 rounded-full text-[13px] whitespace-nowrap outline-none focus-visible:shadow-lux-focus",
                    state === "current"
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground",
                    isLink && "cursor-pointer hover:text-foreground",
                    "transition-colors duration-300 disabled:cursor-default"
                  )}
                >
                  <Bullet state={state} number={index + 1} />
                  {/* Sous `md`, les pastilles seules (demande du 18/10/2026) : le nom de l'étape en
                      cours est déjà dans le sous-titre de la topbar. Il reste lu par un lecteur
                      d'écran, et nomme le bouton. */}
                  <span className="sr-only md:not-sr-only">
                    {toStepLabel(index)}
                  </span>
                </button>
              </li>
              {index < PROPERTY_STEPS.length - 1 ? (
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
