"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { useForm, useWatch } from "react-hook-form"

import {
  createTaxSchema,
  TAX_VALUE_MAX,
  type CreateTaxDto,
  type Tax,
} from "@/features/taxes/dto/schema"

import { useTaxMutation } from "./use-tax-mutation"

// Le formulaire d'ajout et de modification d'une taxe. `tax` présent : il modifie cette taxe ; absent :
// il en ajoute une. Le schéma est celui de la feature (une seule source de vérité avec l'API) : nom, type
// (fixe ou pourcentage, « Fixe » au départ pour un ajout) et valeur entière sont obligatoires, la description est facultative (vide, elle est effacée par le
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
      type: tax?.type ?? "fixed",
      value: tax?.value,
      description: tax?.description ?? "",
    },
  })

  // Passer d'un montant fixe à un pourcentage : un montant de 500 $ ne devient pas « 500 % ». La valeur est
  // vidée plutôt que ramenée à 100 : rien n'est enregistré sans que l'employé l'ait saisi.
  const type = useWatch({ control: form.control, name: "type" })
  useEffect(() => {
    if (type === "percent" && (form.getValues("value") ?? 0) > TAX_VALUE_MAX) {
      form.setValue("value", null as unknown as number, { shouldDirty: true })
    }
  }, [type, form])

  const onSubmit = form.handleSubmit((values) => {
    if (tax) update.mutate({ id: tax.id, dto: values }, { onSuccess })
    else create.mutate(values, { onSuccess })
  })

  return { form, onSubmit, isPending: create.isPending || update.isPending }
}
