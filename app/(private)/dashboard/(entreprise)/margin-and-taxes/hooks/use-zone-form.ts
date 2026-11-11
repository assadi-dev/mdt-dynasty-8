"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import {
  createZoneSchema,
  type CreateZoneDto,
  type Zone,
} from "@/features/zones/dto/schema"

import { useZoneMutation } from "./use-zone-mutation"

// Le formulaire d'ajout et de modification d'un secteur. `zone` présent : il modifie ce secteur ; absent :
// il en ajoute un. Le schéma est celui de la feature (une seule source de vérité avec l'API) : seul le nom
// est obligatoire, la description est facultative (vide, elle est effacée par le service). Le toast part
// de la mutation ; la fenêtre ne se ferme qu'à la réussite (`onSuccess`) : en cas d'échec, la saisie reste.
export function useZoneForm({
  zone,
  onSuccess,
}: {
  zone?: Zone
  onSuccess: () => void
}) {
  const { create, update } = useZoneMutation()

  const form = useForm<CreateZoneDto>({
    resolver: zodResolver(createZoneSchema),
    defaultValues: {
      name: zone?.name ?? "",
      description: zone?.description ?? "",
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    if (zone) update.mutate({ id: zone.id, dto: values }, { onSuccess })
    else create.mutate(values, { onSuccess })
  })

  return { form, onSubmit, isPending: create.isPending || update.isPending }
}
