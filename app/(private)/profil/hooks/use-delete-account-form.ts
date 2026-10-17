"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { ROUTES } from "@/lib/routes"
import { toast } from "@/lib/toaster"

import { submitAccountDeletion } from "../services/submit"
import {
  deleteAccountFormSchema,
  type DeleteAccountValues,
} from "../types/profile"

const EMPTY_VALUES: DeleteAccountValues = { currentPassword: "" }

export function useDeleteAccountForm() {
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)
  // Le compte n'existe plus : le formulaire reste verrouillé le temps de la redirection.
  const [isDeleted, setIsDeleted] = useState(false)

  const form = useForm<DeleteAccountValues>({
    resolver: zodResolver(deleteAccountFormSchema),
    defaultValues: EMPTY_VALUES,
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null)
    const result = await submitAccountDeletion(values)
    if (!result.ok) {
      setServerError(result.message)
      form.resetField("currentPassword")
      return
    }
    setIsDeleted(true)
    toast.success({
      title: "Compte supprimé",
      description: "Votre compte a été supprimé. À bientôt.",
    })
    router.replace(ROUTES.signIn)
    router.refresh()
  })

  // À la fermeture de la fenêtre : rien ne reste de la saisie ni de l'erreur.
  const reset = () => {
    form.reset(EMPTY_VALUES)
    setServerError(null)
  }

  return { form, onSubmit, reset, serverError, isDeleted }
}
