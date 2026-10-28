"use client"

import { useState } from "react"

import type { StepDirection } from "@/components/shared/Motion/step-transition"

// Les étapes d'un formulaire en plusieurs temps (éditeur de bien, fenêtre d'une location / vente) :
// l'étape courante, jusqu'où l'utilisateur est allé, et le sens du dernier déplacement (qui règle
// l'animation, `StepTransition`).
//
// - « Continuer » (`next`) ne passe à l'étape suivante que si `validateStep` accepte l'étape
//   courante : on découvre une erreur au bon moment, pas au clic final.
// - Revenir en arrière (`previous`, les pastilles) est libre et ne valide rien. Les pastilles ne
//   mènent qu'aux étapes déjà atteintes : on ne saute pas une étape pas encore remplie.
// - `initialReached` : une modification part d'un bien complet, toutes les étapes sont atteintes.
// - `blockedCount` compte les refus de « Continuer » depuis le dernier déplacement ; la barre
//   d'action s'en sert pour signaler qu'il manque quelque chose.
export function useFormSteps({
  count,
  validateStep,
  initialReached = 0,
  onStepChange,
}: {
  // Le nombre d'étapes (au moins une).
  count: number
  validateStep: (index: number) => Promise<boolean>
  initialReached?: number
  onStepChange?: (index: number) => void
}) {
  const last = count - 1
  const [current, setCurrent] = useState(0)
  const [reached, setReached] = useState(initialReached)
  const [direction, setDirection] = useState<StepDirection>(1)
  const [blockedCount, setBlockedCount] = useState(0)

  function moveTo(index: number) {
    setDirection(index > current ? 1 : -1)
    setCurrent(index)
    setReached((previous) => Math.max(previous, index))
    setBlockedCount(0)
    onStepChange?.(index)
  }

  // `true` si l'on a changé d'étape.
  async function next() {
    if (current >= last) return false
    if (!(await validateStep(current))) {
      setBlockedCount((total) => total + 1)
      return false
    }
    moveTo(current + 1)
    return true
  }

  function previous() {
    if (current > 0) moveTo(current - 1)
  }

  // Une pastille : seulement une étape atteinte, autre que la courante.
  function goTo(index: number) {
    if (index !== current && index >= 0 && index <= reached) moveTo(index)
  }

  return {
    current,
    reached,
    direction,
    blockedCount,
    isFirst: current === 0,
    isLast: current === last,
    count,
    next,
    previous,
    goTo,
    // Un envoi refusé (l'enregistrement final) : même signal qu'un « Continuer » refusé.
    signalBlocked: () => setBlockedCount((total) => total + 1),
  }
}
