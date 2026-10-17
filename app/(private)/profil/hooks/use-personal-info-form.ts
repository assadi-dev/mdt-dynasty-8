"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"

import type { EmployeeProfile } from "@/features/employees/dto/schema"
import { toast } from "@/lib/toaster"

import { submitPersonalInfo } from "../services/submit"
import { personalInfoSchema, type PersonalInfoValues } from "../types/profile"

export function usePersonalInfoForm(profile: EmployeeProfile) {
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<PersonalInfoValues>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      firstName: profile.firstName,
      lastName: profile.lastName,
      birthDate: profile.birthDate,
      phone: profile.phone,
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null)
    const result = await submitPersonalInfo(values)
    if (!result.ok) {
      setServerError(result.message)
      return
    }
    toast.success({
      title: "Informations enregistrées",
      description: "Votre fiche a été mise à jour.",
    })
    // Les valeurs enregistrées deviennent la référence : « Annuler » y revient, et le
    // bouton Enregistrer se grise tant que rien ne change.
    form.reset(values)
    // La colonne de gauche (téléphone) se relit côté serveur.
    router.refresh()
  })

  // Revient aux dernières valeurs enregistrées.
  const onCancel = () => {
    setServerError(null)
    form.reset()
  }

  return { form, onSubmit, onCancel, serverError }
}
