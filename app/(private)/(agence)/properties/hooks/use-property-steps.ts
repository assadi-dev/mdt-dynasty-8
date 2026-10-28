"use client"

import { useFormSteps } from "@/hooks/use-form-steps"

import { PROPERTY_STEP_COUNT } from "../types/property-step"

// Les étapes de l'éditeur de bien : le hook commun des formulaires en plusieurs temps
// (`useFormSteps`), réglé sur les quatre étapes du bien. « Continuer » valide l'étape courante avant
// d'avancer ; revenir en arrière est libre ; `initialReached` : une modification part d'un bien complet,
// toutes les étapes sont atteintes.
export function usePropertySteps({
  validateStep,
  initialReached = 0,
  onStepChange,
}: {
  validateStep: (index: number) => Promise<boolean>
  initialReached?: number
  onStepChange?: (index: number) => void
}) {
  return useFormSteps({
    count: PROPERTY_STEP_COUNT,
    validateStep,
    initialReached,
    onStepChange,
  })
}
