"use client"

import { useMemo } from "react"
import { useWatch, type Control } from "react-hook-form"

import {
  createPropertySchema,
  type CreatePropertyDto,
} from "@/features/properties/dto/schema"

import { PROPERTY_STEPS } from "../types/property-step"

// Pour chaque étape, vrai quand aucun de ses champs n'est en erreur au regard du schéma complet :
// c'est ce qui coche la liste « Avant publication », étape par étape. Elle se recalcule à chaque
// modification du formulaire, sans attendre qu'un champ soit « touché » : l'aperçu reflète l'état
// réel, pas l'état affiché.
export function usePropertyCompletion(control: Control<CreatePropertyDto>) {
  const values = useWatch({ control })

  return useMemo(() => {
    const result = createPropertySchema.safeParse(values)
    const failing = new Set<PropertyKey>(
      result.success ? [] : result.error.issues.map((issue) => issue.path[0])
    )
    return PROPERTY_STEPS.map((step) =>
      step.fields.every((field) => !failing.has(field))
    )
  }, [values])
}
