"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useState } from "react"
import { useForm, type FieldPath, type UseFormReturn } from "react-hook-form"

import type { StepDirection } from "@/components/shared/Motion/step-transition"

import { EMPLOYEE } from "@/constants/employee"
import {
  createEmployeeFormSchema,
  type CreateEmployeeForm,
  type CreateEmployeeFormDto,
} from "@/features/employees/dto/schema"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { toEmployeeLogin } from "@/lib/employee-login"
import { generatePassword } from "@/lib/generate-password"
import { userFacingMessage } from "@/lib/http-error-message"

import { toCreateEmployeeDto } from "../services/employees.utils"
import { useCheckEmployeeLogin } from "./use-check-employee-login"
import { useEmployeeMutation } from "./use-employee-mutation"

// Les champs de chaque étape : la fiche, puis le compte de connexion et l'affectation (la dernière).
// « Suivant » ne valide que ceux de l'étape affichée.
export const EMPLOYEE_FORM_STEPS = [
  ["lastName", "firstName", "roleId", "gender", "phone", "iban"],
  ["login", "password", "zoneIds"],
] as const satisfies readonly (readonly FieldPath<CreateEmployeeFormDto>[])[]

const LAST_STEP = EMPLOYEE_FORM_STEPS.length - 1

// Le type de l'erreur que « Vérifier » pose sous le champ : elle seule est effacée quand l'identifiant
// change (une erreur de validation du schéma, elle, se corrige par la revalidation de React Hook Form).
const LOGIN_CHECK_ERROR = "login-check"

// Efface le refus que « Vérifier » a écrit sous le champ, et lui seul (une erreur du schéma se corrige
// par la revalidation de React Hook Form).
function clearLoginCheckError(
  form: UseFormReturn<CreateEmployeeFormDto, unknown, CreateEmployeeForm>
) {
  if (form.getFieldState("login").error?.type === LOGIN_CHECK_ERROR) {
    form.clearErrors("login")
  }
}

// Le formulaire « Ajouter un employé », en deux étapes : la fiche, puis le compte de connexion. Le
// schéma est celui de la feature (une seule source de vérité avec l'API), sauf le téléphone : le champ
// ne saisit que ce qui suit « 555- », et `toCreateEmployeeDto` remet le numéro entier à
// l'envoi.
//  - l'identifiant (avant `@<domaine>`, domaine verrouillé) est pré-rempli avec le nom
//    (`prenom.nom`) tant qu'il n'a pas été modifié à la main ;
//  - « Vérifier » demande au serveur si l'identifiant est libre (`loginCheck`), 1,5 s après le clic
//    (`LOGIN_CHECK_DELAY_MS`, le spinner tourne pendant ce temps) : une indication, rien n'est bloqué
//    (`create` tranche) ; le résultat est remis à zéro, et la requête annulée si elle n'est pas
//    partie, dès que l'identifiant change ;
//  - le mot de passe est généré dans le navigateur, jamais choisi : on peut en tirer un autre et
//    le copier, il part avec la fiche et n'est montré qu'ici.
// Le toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite (`onSuccess`).
export function useEmployeeForm({ onSuccess }: { onSuccess: () => void }) {
  const { create } = useEmployeeMutation()
  const check = useCheckEmployeeLogin()
  const { reset: resetLoginCheck, cancel: cancelLoginCheck } = check
  // Tiré une seule fois, à l'ouverture de la fenêtre (son contenu est recréé à chaque ouverture).
  const [initialPassword] = useState(generatePassword)

  const form = useForm<CreateEmployeeFormDto, unknown, CreateEmployeeForm>({
    resolver: zodResolver(createEmployeeFormSchema),
    defaultValues: {
      lastName: "",
      firstName: "",
      gender: undefined,
      roleId: "",
      phone: "",
      iban: "",
      zoneIds: [],
      login: "",
      password: initialPassword,
    },
  })

  // Le refus du serveur à l'envoi (identifiant déjà pris, grade refusé…) : son message quand c'est un refus
  // (4xx, écrit pour l'utilisateur), sinon un texte générique, jamais de détail technique. `null` au
  // début de chaque envoi : deux refus identiques de suite secouent deux fois le formulaire.
  const serverError = create.error
    ? (userFacingMessage(create.error) ?? EMPLOYEE.error.create)
    : null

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
    // Le refus du serveur appartient à l'étape du compte : il ne reste pas affiché au retour.
    create.reset()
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

  // Un résultat ne vaut que pour l'identifiant vérifié : dès qu'il change (frappe, ou pré-remplissage
  // quand le nom change), la vérification en cours est annulée (si elle attendait encore sa requête, elle
  // ne part pas), le bouton revient au repos et le refus affiché sous le champ disparaît.
  useEffect(
    () =>
      form.subscribe({
        name: "login",
        formState: { values: true },
        callback: () => {
          // Annuler d'abord : une vérification encore dans son délai d'attente ne doit pas partir.
          cancelLoginCheck()
          resetLoginCheck()
          clearLoginCheckError(form)
        },
      }),
    [form, resetLoginCheck, cancelLoginCheck]
  )

  // Le serveur dit si l'identifiant est libre ; s'il ne l'est pas (déjà pris, ou invalide), son message
  // s'écrit sous le champ, et une panne reste générique (aucun détail technique). Revérifier le même
  // identifiant efface d'abord l'ancien refus : il ne doit pas rester sous un « Disponible ».
  const verifyLogin = () => {
    clearLoginCheckError(form)
    check.mutate(form.getValues("login") ?? "", {
      onError: (error) =>
        form.setError("login", {
          type: LOGIN_CHECK_ERROR,
          message: userFacingMessage(error) ?? EMPLOYEE.form.checkLogin.failed,
        }),
    })
  }

  const regeneratePassword = () =>
    form.setValue("password", generatePassword(), { shouldValidate: true })

  const copy = useCopyToClipboard()
  const copyPassword = () =>
    copy(form.getValues("password") ?? "", {
      success: EMPLOYEE.success.copyPassword,
      error: EMPLOYEE.error.copyPassword,
    })

  // Une erreur dans une étape précédente (ne devrait pas arriver : « Suivant » l'a validée) y
  // ramène, pour que son message soit visible.
  const submit = form.handleSubmit(
    (values) => create.mutate(toCreateEmployeeDto(values), { onSuccess }),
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
    serverError,
    loginCheck: { status: check.status, verify: verifyLogin },
    regeneratePassword,
    copyPassword,
  }
}
