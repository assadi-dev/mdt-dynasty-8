"use client"

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  InfoIcon,
} from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"
import { PROPERTY } from "@/constants/property"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

import { PROPERTY_STEPS } from "../../types/property-step"

const FADE = { duration: 0.2, ease: EASE_OUT }

// La barre d'action (maquette `Action Bar`), au pied de la colonne de l'aperçu (demandé le 05/11/2026) : le rappel de
// règle de l'étape en haut, puis, sur toute la largeur de la colonne, « Précédent » (atténué à l'étape 1) à gauche et
// « Continuer » à droite (`justify-between`), qui devient « Publier le bien » à la dernière étape (« Enregistrer » en
// modification).
//
// Le rappel change avec l'étape (fondu). Quand « Continuer » est refusé (`blockedCount` monte), il
// passe en corail et se secoue une fois : l'utilisateur sait qu'il manque quelque chose même si
// le champ en cause n'est pas à l'écran. Une étape sans rappel (les photos : leur erreur est dans le champ) n'a pas
// de ligne d'état du tout, icône comprise.
export function PropertyActionBar({
  step,
  isLast,
  isEditing,
  isPending,
  locked = false,
  blockedCount,
  onPrevious,
  onNext,
  className,
}: {
  step: number
  isLast: boolean
  isEditing: boolean
  isPending: boolean
  // Un enregistrement est lancé ailleurs (« Enregistrer » du haut) : les boutons sont inactifs, mais gardent leur libellé.
  locked?: boolean
  blockedCount: number
  onPrevious: () => void
  onNext: () => void
  className?: string
}) {
  const blocked = blockedCount > 0
  const hint = PROPERTY.steps[PROPERTY_STEPS[step].id].hint
  const finalLabel = isEditing ? PROPERTY.button.save : PROPERTY.button.publish
  const label = isPending
    ? PROPERTY.button.saving
    : isLast
      ? finalLabel
      : PROPERTY.button.next

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {hint ? (
        <div
          role="status"
          className={cn(
            "flex items-center gap-2 text-xs transition-colors duration-300",
            blocked ? "text-danger-text" : "text-muted-foreground"
          )}
        >
          <InfoIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={step}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={FADE}
            >
              {/* Remonté à chaque refus : la secousse rejoue. */}
              <motion.span
                key={blockedCount}
                className="inline-block"
                animate={blocked ? { x: [0, -6, 6, -4, 4, 0] } : undefined}
                transition={{ duration: 0.4 }}
              >
                {hint}
              </motion.span>
            </motion.span>
          </AnimatePresence>
        </div>
      ) : null}

      <div className="grid w-full items-center gap-2.5 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline"
          disabled={step === 0 || isPending || locked}
          onClick={onPrevious}
          className="h-9 flex-1 gap-2 rounded-[10px] border-foreground/12 px-4 text-[13px] font-medium text-muted-foreground hover:bg-foreground/8 hover:text-foreground disabled:opacity-45 sm:flex-none dark:border-foreground/12 dark:bg-transparent dark:hover:bg-foreground/8"
        >
          <ArrowLeftIcon className="size-[15px]" />
          {PROPERTY.button.previous}
        </Button>
        {/* Sur la dernière étape le bouton envoie le formulaire ; avant, il fait avancer. */}
        <Button
          type={isLast ? "submit" : "button"}
          disabled={isPending || locked}
          onClick={isLast ? undefined : onNext}
          className="h-9 flex-1 gap-2 rounded-[10px] px-4.5 text-[13.5px] font-semibold sm:flex-none"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={label}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15, ease: EASE_OUT }}
              className="inline-flex items-center gap-2"
            >
              {label}
              {isPending ? (
                <LoaderSpinner />
              ) : isLast ? (
                <CheckIcon />
              ) : (
                <ArrowRightIcon />
              )}
            </motion.span>
          </AnimatePresence>
        </Button>
      </div>
    </div>
  )
}
