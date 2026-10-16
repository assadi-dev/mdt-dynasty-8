"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { createAdmin } from "../services/create-admin"
import {
  createAdminSchema,
  type CreateAdminValues,
} from "../types/create-admin"

export function useCreateAdminForm() {
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<CreateAdminValues>({
    resolver: zodResolver(createAdminSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null)
    const result = await createAdmin(values)
    if (!result.ok) {
      setServerError(result.message)
      form.resetField("password")
      form.resetField("confirmPassword")
      return
    }
    // Le compte existe et, en principe, la session est ouverte : tableau de bord.
    // `(setup)` n'est plus accessible, `replace` évite d'y revenir par « précédent ».
    router.replace(result.redirectTo)
    router.refresh()
  })

  return { form, onSubmit, serverError }
}
