"use client"

import { useMutation } from "@tanstack/react-query"

import { CONSENT } from "@/constants/consent"
import { toast } from "@/lib/toaster"

import { answerConsentApi } from "../services/consent"

type ConsentAnswer = { accept: boolean; scope: string | undefined }

// Reste « en cours » après la réussite : le navigateur part vers l'assistant, les boutons ne se rouvrent pas.
export function useConsent() {
  return useMutation({
    mutationFn: ({ accept, scope }: ConsentAnswer) =>
      answerConsentApi(accept, scope),
    onError: () => toast.error({ title: CONSENT.error.title }),
  })
}
