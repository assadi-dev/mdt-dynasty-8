"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { toast } from "@/lib/toaster"

import { submitPasswordChange } from "../services/submit"
import {
  changePasswordSchema,
  type ChangePasswordValues,
} from "../types/profile"

const EMPTY_VALUES: ChangePasswordValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
}

export function useChangePasswordForm() {
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY_VALUES,
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null)
    const result = await submitPasswordChange(values)
    if (!result.ok) {
      setServerError(result.message)
      form.resetField("currentPassword")
      return
    }
    toast.success({
      title: "Mot de passe modifié",
      description: "Vos autres appareils ont été déconnectés.",
    })
    form.reset(EMPTY_VALUES)
    // « Modifié pour la dernière fois… » se relit côté serveur.
    router.refresh()
  })

  return { form, onSubmit, serverError }
}
