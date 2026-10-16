"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import { signInWithEmail } from "../services/login"
import { loginSchema, type LoginValues } from "../types/login"

export function useLoginForm(callbackUrl: string | undefined) {
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", rememberMe: false },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null)
    const result = await signInWithEmail(values, callbackUrl)
    if (!result.ok) {
      setServerError(result.message)
      form.resetField("password")
      return
    }
    // `replace` : le retour arrière ne doit pas ramener sur le formulaire de connexion.
    router.replace(result.redirectTo)
    router.refresh()
  })

  return { form, onSubmit, serverError }
}
