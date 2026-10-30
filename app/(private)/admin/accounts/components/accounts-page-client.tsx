"use client"

import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { ACCOUNT } from "@/constants/account"
import { toFullName } from "@/lib/full-name"

import { useAccountRowActions } from "../hooks/use-account-row-actions"
import { useAccountsTable } from "../hooks/use-accounts-table"
import type { AccountAbilities } from "../types/account"
import { createAccountColumns } from "./table/account-columns"
import { AccountsEmpty } from "./table/accounts-empty"
import { RoleFilter } from "./table/role-filter"
import { StatusFilter } from "./table/status-filter"

// La page Comptes (maquette `XrvD4`) : la vue « accès » des membres de l'agence, branchée sur
// `GET /api/v1/accounts`. Recherche (nom, identifiant), filtres (statut, rôles), tri, page et
// colonnes affichées passent par `useAccountsTable`. Chaque ligne a son menu « ⋮ » : suspendre ou
// lever la suspension, attribuer un rôle, réinitialiser le mot de passe, déconnecter tous les
// appareils, modifier (la fiche), puis supprimer (le compte part avec sa fiche, archivée). Un compte
// se crée avec sa fiche, sur la page Employés : pas de bouton d'ajout ici.
export function AccountsPageClient({
  abilities,
}: {
  abilities: AccountAbilities
}) {
  const list = useAccountsTable()
  const actions = useAccountRowActions({ abilities })

  const columns = useMemo(
    () => createAccountColumns({ abilities, actions }),
    [abilities, actions]
  )

  return (
    <Reveal className="flex flex-col gap-5">
      <RevealItem>
        <DataTable
          label={ACCOUNT.table.label}
          columns={columns}
          data={list.accounts}
          controls={list.controls}
          total={list.total}
          pageCount={list.pageCount}
          isLoading={list.isPending}
          isRefetching={list.isRefetching}
          isError={list.isError}
          onRetry={() => list.refetch()}
          empty={
            <AccountsEmpty
              isFiltered={list.isFiltered}
              onReset={list.resetFilters}
            />
          }
          search={ACCOUNT.search}
          filters={
            <>
              <StatusFilter
                value={list.status}
                onValueChange={list.setStatus}
              />
              <RoleFilter
                value={list.roleIds}
                onValueChange={list.setRoleIds}
              />
            </>
          }
          getRowLabel={toFullName}
        />
      </RevealItem>
    </Reveal>
  )
}
