"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import {
  createTaxSchema,
  type CreateTaxDto,
  type Tax,
} from "@/features/taxes/dto/schema"

import { useTaxMutation } from "./use-tax-mutation"

// Le formulaire d'ajout et de modification d'une taxe. `tax` présent : il modifie cette taxe ; absent :
// il en ajoute une. Le schéma est celui de la feature (une seule source de vérité avec l'API) : nom et
// taux entier sont obligatoires, la description est facultative (vide, elle est effacée par le
// service). Le toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite (`onSuccess`) : en
// cas d'échec, la saisie reste.
export function useTaxForm({
  tax,
  onSuccess,
}: {
  tax?: Tax
  onSuccess: () => void
}) {
  const { create, update } = useTaxMutation()

  const form = useForm<CreateTaxDto>({
    resolver: zodResolver(createTaxSchema),
    defaultValues: {
      name: tax?.name ?? "",
      value: tax?.value,
      description: tax?.description ?? "",
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    if (tax) update.mutate({ id: tax.id, dto: values }, { onSuccess })
    else create.mutate(values, { onSuccess })
  })

  return { form, onSubmit, isPending: create.isPending || update.isPending }
}
