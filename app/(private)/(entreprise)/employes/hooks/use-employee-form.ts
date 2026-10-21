"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useState } from "react"
import { useForm, type FieldPath } from "react-hook-form"

import type { StepDirection } from "@/components/shared/Motion/step-transition"

import { EMPLOYEE } from "@/constants/employee"
import {
  createEmployeeSchema,
  type CreateEmployee,
  type CreateEmployeeDto,
} from "@/features/employees/dto/schema"
import { toEmployeeLogin } from "@/lib/employee-login"
import { generatePassword } from "@/lib/generate-password"
import { toast } from "@/lib/toaster"

import { useEmployeeMutation } from "./use-employee-mutation"

// Les champs de chaque étape : la fiche, puis le compte de connexion (la dernière). « Suivant » ne
// valide que ceux de l'étape affichée.
export const EMPLOYEE_FORM_STEPS = [
  ["lastName", "firstName", "roleId", "gender", "phone", "iban"],
  ["login", "password"],
] as const satisfies readonly (readonly FieldPath<CreateEmployeeDto>[])[]

const LAST_STEP = EMPLOYEE_FORM_STEPS.length - 1

// Le formulaire « Ajouter un employé », en deux étapes : la fiche, puis le compte de connexion. Le
// schéma est celui de la feature (une seule source de vérité avec l'API).
//  - l'identifiant (avant `@<domaine>`, domaine verrouillé) est pré-rempli avec le nom
//    (`prenom.nom`) tant qu'il n'a pas été modifié à la main ;
//  - le mot de passe est généré dans le navigateur, jamais choisi : on peut en tirer un autre et
//    le copier, il part avec la fiche et n'est montré qu'ici.
// Le toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite (`onSuccess`).
export function useEmployeeForm({ onSuccess }: { onSuccess: () => void }) {
  const { create } = useEmployeeMutation()
  // Tiré une seule fois, à l'ouverture de la fenêtre (son contenu est recréé à chaque ouverture).
  const [initialPassword] = useState(generatePassword)

  const form = useForm<CreateEmployeeDto, unknown, CreateEmployee>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      lastName: "",
      firstName: "",
      gender: undefined,
      roleId: "",
      phone: "",
      iban: "",
      login: "",
      password: initialPassword,
    },
  })

  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState<StepDirection>(1)
  const isLastStep = step === LAST_STEP

  // L'étape suivante, si les champs de celle-ci sont valides (leurs erreurs s'affichent sinon).
  const next = async () => {
    if (!(await form.trigger([...EMPLOYEE_FORM_STEPS[step]]))) return
    setDirection(1)
    setStep((current) => Math.min(current + 1, LAST_STEP))
  }

  // Revenir en arrière ne valide rien : la saisie reste.
  const goBackTo = (index: number) => {
    if (index < 0 || index >= step) return
    setDirection(-1)
    setStep(index)
  }
  const back = () => goBackTo(step - 1)

  // Abonnement aux changements du formulaire (système externe à React) : le nom réécrit
  // l'identifiant tant que l'utilisateur ne l'a pas touché.
  useEffect(
    () =>
      form.subscribe({
        name: ["firstName", "lastName"],
        formState: { values: true },
        callback: ({ values }) => {
          if (form.getFieldState("login").isDirty) return
          form.setValue(
            "login",
            toEmployeeLogin({
              firstName: values.firstName ?? "",
              lastName: values.lastName ?? "",
            })
          )
        },
      }),
    [form]
  )

  const regeneratePassword = () =>
    form.setValue("password", generatePassword(), { shouldValidate: true })

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(form.getValues("password") ?? "")
      toast.success({ title: EMPLOYEE.success.copyPassword })
    } catch {
      toast.error({ title: EMPLOYEE.error.copyPassword })
    }
  }

  // Une erreur dans une étape précédente (ne devrait pas arriver : « Suivant » l'a validée) y
  // ramène, pour que son message soit visible.
  const submit = form.handleSubmit(
    (values) => create.mutate(values, { onSuccess }),
    (errors) => {
      const firstInvalid = EMPLOYEE_FORM_STEPS.findIndex((fields) =>
        fields.some((field) => field in errors)
      )
      if (firstInvalid !== -1 && firstInvalid < step) {
        setDirection(-1)
        setStep(firstInvalid)
      }
    }
  )

  // L'envoi du formulaire (Entrée dans un champ) : à la dernière étape seulement ; avant, il passe
  // à l'étape suivante. Aucun bouton n'est `submit` : « Ajouter l'employé » appelle `submit`.
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isLastStep) return submit()
    return next()
  }

  return {
    form,
    onSubmit,
    submit,
    step,
    direction,
    isLastStep,
    next,
    back,
    goBackTo,
    isPending: create.isPending,
    regeneratePassword,
    copyPassword,
  }
}
