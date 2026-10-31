"use client"

import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Pagination } from "@/components/shared/pagination/pagination"

import {
  TEAM_MEMBER_PAGE_SIZES,
  useTeamMembersList,
} from "../hooks/use-team-members-list"
import { MemberCard } from "./card/member-card"
import { MemberCardGrid } from "./card/member-card-grid"
import { MembersEmpty } from "./card/members-empty"
import { TrombinoscopeToolbar } from "./trombinoscope-toolbar"

// La page Trombinoscope (maquette « BO Trombinoscope V4 ») : la barre d'outils (recherche et nombre
// de membres), la grille de cartes portrait et la pagination. Lecture seule : ni sélection, ni
// fenêtre, ni droit à calculer (une session suffit, cf. `decisions/trombinoscope.md`). Le composant
// `page.tsx` reste un Server Component.
export function TrombinoscopePageClient() {
  const list = useTeamMembersList()

  return (
    <Reveal className="flex flex-col gap-5">
      <RevealItem>
        <TrombinoscopeToolbar
          search={list.search}
          onSearchChange={list.setSearch}
          total={list.isPending || list.isError ? null : list.total}
        />
      </RevealItem>

      <RevealItem className="flex flex-col gap-5">
        <MemberCardGrid
          members={list.members}
          isPending={list.isPending}
          isRefetching={list.isRefetching}
          isError={list.isError}
          onRetry={() => list.refetch()}
          empty={
            <MembersEmpty
              isFiltered={list.isFiltered}
              onReset={list.resetSearch}
            />
          }
          renderCard={(member, index) => (
            <MemberCard key={member.id} member={member} index={index} />
          )}
        />
        {!list.isPending && !list.isError && list.total > 0 ? (
          <Pagination
            page={list.page}
            pageCount={list.pageCount}
            pageSize={list.pageSize}
            pageSizeOptions={TEAM_MEMBER_PAGE_SIZES}
            onPageChange={list.setPage}
            onPageSizeChange={list.setPageSize}
          />
        ) : null}
      </RevealItem>
    </Reveal>
  )
}
