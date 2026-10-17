"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { useForm, type FieldErrors, type Resolver } from "react-hook-form"

import { createAdmin } from "../services/create-admin"
import {
  ACCOUNT_STEP_FIELDS,
  createAdminAccountSchema,
  createAdminSchema,
  type CreateAdminStep,
  type CreateAdminValues,
} from "../types/create-admin"

const FIRST_FIELD: Record<CreateAdminStep, keyof CreateAdminValues> = {
  1: "email",
  2: "firstName",
}

export function useCreateAdminForm() {
  const router = useRouter()
  const [step, setStep] = useState<CreateAdminStep>(1)
  const [serverError, setServerError] = useState<string | null>(null)

  // Le resolver valide l'étape 1 seule tant qu'on y est (sinon « Continuer » afficherait les
  // erreurs d'une fiche que personne n'a encore vue), puis tout le formulaire à l'envoi.
  // Il lit l'étape dans une ref : RHF garde le resolver passé au premier rendu.
  const stepRef = useRef<CreateAdminStep>(1)
  useEffect(() => {
    stepRef.current = step
  }, [step])
  const resolver: Resolver<CreateAdminValues> = (values, context, options) => {
    const schema =
      stepRef.current === 1 ? createAdminAccountSchema : createAdminSchema
    return (zodResolver(schema) as unknown as Resolver<CreateAdminValues>)(
      values,
      context,
      options
    )
  }

  const form = useForm<CreateAdminValues>({
    resolver,
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      firstName: "",
      lastName: "",
      gender: undefined,
      phone: "",
      birthDate: "",
      iban: "",
    },
  })

  // « Continuer » valide avec `trigger`, pas avec un envoi : RHF ne revalide alors pas à la
  // frappe. On le fait ici : un champ en erreur se revalide dès qu'on le modifie, pour que son
  // message disparaisse une fois corrigé. Modifier le mot de passe revalide aussi la
  // confirmation (l'erreur « ne correspondent pas » est portée par ce champ).
  useEffect(() => {
    const subscription = form.watch((_values, { name }) => {
      if (!name) return
      const related =
        name === "password" ? [name, "confirmPassword" as const] : [name]
      const withError = related.filter(
        (field) => form.getFieldState(field).error
      )
      if (withError.length > 0) void form.trigger(withError)
    })
    return () => subscription.unsubscribe()
  }, [form])

  // Change d'étape : le focus va au premier champ de l'étape (pas au chargement de la page).
  const previousStep = useRef(step)
  useEffect(() => {
    if (previousStep.current === step) return
    previousStep.current = step
    form.setFocus(FIRST_FIELD[step])
  }, [step, form])

  const goToNextStep = async () => {
    setServerError(null)
    if (await form.trigger([...ACCOUNT_STEP_FIELDS])) setStep(2)
  }

  const goBack = () => {
    setServerError(null)
    setStep(1)
  }

  const submitAdmin = form.handleSubmit(
    async (values) => {
      setServerError(null)
      const result = await createAdmin(values)
      if (!result.ok) {
        // Les mots de passe restent saisis : ils sont à l'étape 1, hors de vue, et un nouvel
        // essai ne doit pas obliger à y retourner.
        setServerError(result.message)
        return
      }
      // Le compte existe et, en principe, la session est ouverte : tableau de bord.
      // `(setup)` n'est plus accessible, `replace` évite d'y revenir par « précédent ».
      router.replace(result.redirectTo)
      router.refresh()
    },
    // Un champ du compte invalide à l'envoi (cas de bord) : retour à l'étape 1 pour le voir.
    (errors: FieldErrors<CreateAdminValues>) => {
      if (ACCOUNT_STEP_FIELDS.some((field) => errors[field])) setStep(1)
    }
  )

  // Entrée dans un champ : « Continuer » à l'étape 1, l'envoi à l'étape 2.
  const onSubmit: React.FormEventHandler<HTMLFormElement> = (event) => {
    if (step === 1) {
      event.preventDefault()
      void goToNextStep()
      return
    }
    return submitAdmin(event)
  }

  return { form, step, onSubmit, goBack, serverError }
}
