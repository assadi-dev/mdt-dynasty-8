"use client"

import { useCallback } from "react"

import { toast } from "@/lib/toaster"

// Copie un texte dans le presse-papiers et le dit par un toast (`success` ou `error`, écrits par
// l'appelant : le texte vient de `constants/`).
export function useCopyToClipboard() {
  return useCallback(
    async (text: string, messages: { success: string; error: string }) => {
      try {
        await navigator.clipboard.writeText(text)
        toast.success({ title: messages.success })
      } catch {
        toast.error({ title: messages.error })
      }
    },
    []
  )
}
