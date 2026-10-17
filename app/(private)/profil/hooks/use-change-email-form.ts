"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { toast } from "@/lib/toaster"

import { submitEmailChange } from "../services/submit"
import { changeEmailFormSchema, type ChangeEmailValues } from "../types/profile"

const EMPTY_VALUES: ChangeEmailValues = { newEmail: "", currentPassword: "" }

export function useChangeEmailForm() {
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<ChangeEmailValues>({
    resolver: zodResolver(changeEmailFormSchema),
    defaultValues: EMPTY_VALUES,
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null)
    const result = await submitEmailChange(values)
    if (!result.ok) {
      setServerError(result.message)
      form.resetField("currentPassword")
      return
    }
    toast.success({
      title: "Adresse e-mail mise à jour",
      description: `Utilisez ${values.newEmail} à votre prochaine connexion.`,
    })
    form.reset(EMPTY_VALUES)
    // L'adresse affichée (carte, colonne de gauche, menu du compte) se relit côté serveur.
    router.refresh()
  })

  return { form, onSubmit, serverError }
}
