"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useFieldArray, useForm } from "react-hook-form"

import {
  createClientDocumentsSchema,
  type CreateClientDocuments,
  type CreateClientDocumentsDto,
} from "@/features/client-documents/dto/schema"
import { useFormSteps } from "@/hooks/use-form-steps"

import { toFileKey } from "../services/client-documents.utils"
import { useClientDocumentIntake } from "./use-client-document-intake"
import { useClientDocumentMutation } from "./use-client-document-mutation"

const FILES_STEP = 0

// Le formulaire d'ajout de documents, **multiple** (10 fichiers au plus) et en deux étapes : 1. les fichiers (zone de
// dépôt, liste des fichiers choisis), 2. le titre et la description, facultatifs, de chacun. Le schéma est celui de
// la feature (une seule source de vérité avec l'API : format, taille, longueurs, nombre de fichiers).
//  - « Suivant » valide la liste des fichiers (au moins un, chacun valide) avant d'avancer ;
//  - l'envoi part fichier par fichier (`createMany`), avec sa progression ; la fenêtre ne se ferme que si tout est
//    ajouté. Sinon les fichiers ajoutés quittent la liste, ceux qui ont échoué restent à réessayer (le toast dit
//    pourquoi) ;
//  - le toast part de la mutation, pas du formulaire.
export function useClientDocumentForm({
  clientId,
  onSuccess,
}: {
  clientId: string
  onSuccess: () => void
}) {
  const { createMany } = useClientDocumentMutation()
  const [progress, setProgress] = useState<{
    done: number
    total: number
  } | null>(null)

  const form = useForm<
    CreateClientDocumentsDto,
    unknown,
    CreateClientDocuments
  >({
    resolver: zodResolver(createClientDocumentsSchema),
    defaultValues: { documents: [] },
  })
  const files = useFieldArray({ control: form.control, name: "documents" })

  // La zone de dépôt remet les fichiers qu'elle accepte (de la place, pas de doublon) à la liste.
  const intake = useClientDocumentIntake({
    known: files.fields.map(({ file }) => toFileKey(file)),
    onAccept: (accepted) => {
      files.append(
        accepted.map((file) => ({ file, title: "", description: "" }))
      )
      // Le refus « Choisissez au moins un fichier. » n'a plus lieu d'être.
      form.clearErrors("documents")
    },
  })

  const steps = useFormSteps({
    count: 2,
    validateStep: (index) =>
      index === FILES_STEP ? form.trigger("documents") : Promise.resolve(true),
  })

  const submit = form.handleSubmit(async ({ documents }) => {
    setProgress({ done: 0, total: documents.length })
    try {
      const result = await createMany.mutateAsync({
        clientId,
        documents,
        onProgress: (done, total) => setProgress({ done, total }),
      })
      if (result.fail.length === 0) return onSuccess()
      // Les fichiers ajoutés quittent la liste ; ceux qui ont échoué restent, à réessayer.
      files.remove(result.success)
    } finally {
      setProgress(null)
    }
  })

  // « Entrée » dans un champ : sur la première étape elle fait avancer, elle n'envoie rien.
  const onSubmit = (event?: React.BaseSyntheticEvent) => {
    if (steps.isLast) return submit(event)
    event?.preventDefault()
    return steps.next()
  }

  return {
    form,
    files,
    intake,
    steps,
    onSubmit,
    submit,
    progress,
    isPending: createMany.isPending,
    // Retirer un fichier : un refus d'avant n'a plus lieu d'être.
    removeFile: (index: number) => {
      files.remove(index)
      form.clearErrors("documents")
    },
  }
}
