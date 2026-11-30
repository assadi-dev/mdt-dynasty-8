"use client"

import { useState } from "react"
import type { Control } from "react-hook-form"

import { useFetchClientCollection } from "@/app/(private)/dashboard/(agence)/clients/hooks/use-fetch-client-collection"
import { BO_COMBOBOX } from "@/components/shared/Inputs/bo-field"
import { TRANSACTION } from "@/constants/transaction"
import type { CreateTransactionDto } from "@/features/transactions/dto/schema"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { toFullName, toInitials } from "@/lib/full-name"
import { cn } from "@/lib/utils"

import type { TransactionClientChoice } from "../../types/transaction"
import { RemoteComboboxField } from "./remote-combobox-field"

// Les résultats d'une recherche : assez pour parcourir, sans charger l'annuaire (la frappe affine).
const CLIENTS_PAGE_SIZE = 50
const SEARCH_DELAY_MS = 300
// Une seule référence tant que rien n'est chargé : une liste neuve à chaque rendu ferait croire à la liste
// qu'elle change.
const NO_CLIENTS: TransactionClientChoice[] = []

// Un rond aux initiales du client, de 24 px dans le champ et de 32 px dans la liste.
function ClientAvatar({
  client,
  className,
}: {
  client: TransactionClientChoice
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-tint/16 text-[10px] font-bold text-gold",
        className
      )}
    >
      {toInitials(client)}
    </span>
  )
}

// « Client » (étape 1, maquette `DKaWZ`) : une liste avec recherche côté serveur (nom, prénom, téléphone), qui
// ne propose que les clients vivants (`isDead: false`) : on ne conclut pas une vente avec un client décédé. Les
// derniers enregistrés viennent en premier : un client qu'on vient de créer est en tête de liste. Le client choisi
// montre son avatar aux initiales dans le champ, et son téléphone dessous, en lecture seule : il vient de la
// fiche client.
export function ClientField({
  control,
  selected,
  onSelect,
}: {
  control: Control<CreateTransactionDto>
  selected: TransactionClientChoice | null
  onSelect: (client: TransactionClientChoice | null) => void
}) {
  const T = TRANSACTION.form.client
  const [search, setSearch] = useState("")
  const clients = useFetchClientCollection({
    search: useDebouncedValue(search, SEARCH_DELAY_MS),
    pageSize: CLIENTS_PAGE_SIZE,
    isDead: false,
    orderBy: "createdAt",
    orderDirection: "desc",
  })

  return (
    <RemoteComboboxField
      control={control}
      name="clientId"
      label={T.label}
      required
      items={
        (clients.data?.items as TransactionClientChoice[] | undefined) ??
        NO_CLIENTS
      }
      selected={selected}
      onSelect={onSelect}
      onSearch={setSearch}
      getValue={(client) => client.id}
      getLabel={toFullName}
      renderLeading={(client) => (
        <ClientAvatar client={client} className="size-6" />
      )}
      renderItem={(client) => (
        <>
          <ClientAvatar client={client} className="size-8 text-[11px]" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[13px] font-semibold text-foreground">
              {toFullName(client)}
            </span>
            <span className="truncate text-[11.5px] text-muted-foreground">
              {client.phone || T.noPhone}
            </span>
          </span>
        </>
      )}
      placeholder={T.placeholder}
      emptyText={T.empty}
      errorText={T.loadError}
      isPending={clients.isPending || clients.isPlaceholderData}
      isError={clients.isError}
      hint={
        selected ? `${selected.phone || T.noPhone} · ${T.phone}` : undefined
      }
      {...BO_COMBOBOX}
      itemClassName="min-h-12"
    />
  )
}
