"use client"

import { UserRoundIcon } from "lucide-react"
import { useMemo } from "react"

import { DataTableMultiSelectFilter } from "@/components/shared/DataTable/data-table-multi-select-filter"
import { AUDIT_LOG } from "@/constants/audit-log"
import { toFullName } from "@/lib/full-name"

import { useFetchTeamMemberCollection } from "@/app/(private)/dashboard/(entreprise)/trombinoscope/hooks/use-fetch-team-member-collection"

// Les auteurs possibles : l'équipe, du plus haut rang au plus bas, en une page (l'agence tient dans la taille maximale d'une page).
const TEAM_QUERY = { pageSize: 100, orderBy: "rank" } as const

// Le filtre « Auteur » de la barre d'outils : plusieurs employés à la fois. Les choix viennent du trombinoscope
// (`GET /employees/team`, ouvert à toute session : aucune donnée RH) ; même requête, même cache. Désactivé tant qu'ils chargent (ou
// si leur chargement échoue). Une action sans employé (le seed) n'a pas d'auteur à filtrer.
export function AuthorFilter({
  value,
  onValueChange,
}: {
  value: string[]
  onValueChange: (value: string[]) => void
}) {
  const { data: team } = useFetchTeamMemberCollection(TEAM_QUERY)
  const options = useMemo(
    () =>
      (team?.items ?? []).map((member) => ({
        value: member.id,
        label: toFullName(member),
      })),
    [team]
  )

  return (
    <DataTableMultiSelectFilter
      label={AUDIT_LOG.filter.author.label}
      allLabel={AUDIT_LOG.filter.author.all}
      searchPlaceholder={AUDIT_LOG.filter.author.search}
      emptyText={AUDIT_LOG.filter.author.empty}
      icon={UserRoundIcon}
      options={options}
      value={value}
      onValueChange={onValueChange}
      disabled={!team}
    />
  )
}
