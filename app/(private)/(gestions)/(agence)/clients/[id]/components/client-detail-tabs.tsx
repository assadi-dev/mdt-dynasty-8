"use client"

import { FileTextIcon, FolderOpenIcon, SearchXIcon } from "lucide-react"

import { SearchField } from "@/components/shared/Inputs/search-field"
import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CLIENT } from "@/constants/client"
import { CLIENT_CONTRACT } from "@/constants/client-contract"

import type { useClientContractsList } from "../hooks/use-client-contracts-list"
import { CLIENT_TABS, type ClientTab } from "../types/contract"
import { ContractBento } from "./card/contract-bento"

// Onglets de la maquette : pastilles sans conteneur, l'onglet ouvert sur fond or léger.
const TRIGGER_CLASS_NAME =
  "h-auto flex-none rounded-[10px] px-4 py-[9px] text-[13px] font-medium text-lux-muted hover:text-lux-cream data-active:bg-lux-gold/16 data-active:font-semibold data-active:text-lux-gold dark:text-lux-muted dark:hover:text-lux-cream dark:data-active:border-transparent dark:data-active:bg-lux-gold/16 dark:data-active:text-lux-gold"

type ContractsList = ReturnType<typeof useClientContractsList>

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xl font-bold text-lux-cream">{children}</h2>
}

// Locations ou Ventes : le titre, la recherche et la grille bento.
function ContractsPanel({ list }: { list: ContractsList }) {
  const { kind } = list
  if (kind === null) return null

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle>{CLIENT.detail.tabs[list.tab]}</SectionTitle>
      <SearchField
        value={list.search}
        onChange={list.setSearch}
        label={CLIENT_CONTRACT.search.label}
        placeholder={CLIENT_CONTRACT.search.placeholder}
      />
      <ContractBento
        contracts={list.contracts}
        label={CLIENT_CONTRACT.list[kind]}
        isPending={list.isPending}
        isRefetching={list.isRefetching}
        isError={list.isError}
        onRetry={() => list.refetch()}
        empty={
          list.isSearching ? (
            <ListEmpty
              icon={SearchXIcon}
              title={CLIENT_CONTRACT.empty.searchTitle}
              description={CLIENT_CONTRACT.empty.searchDescription}
              actionLabel={CLIENT_CONTRACT.search.reset}
              onAction={list.resetSearch}
            />
          ) : (
            <ListEmpty
              icon={FileTextIcon}
              title={CLIENT_CONTRACT.empty[kind].title}
              description={CLIENT_CONTRACT.empty[kind].description}
            />
          )
        }
      />
    </div>
  )
}

// Mandat perquisition et Prestige listent des fichiers : pas de feature de stockage pour
// l'instant, donc un état vide.
function FilesPanel({ tab }: { tab: ClientTab }) {
  return (
    <div className="flex flex-col gap-4">
      <SectionTitle>{CLIENT.detail.tabs[tab]}</SectionTitle>
      <ListEmpty
        icon={FolderOpenIcon}
        title={CLIENT.detail.files.title}
        description={CLIENT.detail.files.description}
      />
    </div>
  )
}

// Le panneau de droite de la fiche : les quatre onglets (dans l'URL, `?onglet=`) et le panneau de
// l'onglet ouvert. Le panneau d'un onglet qu'on quitte est démonté : sa recherche repart de zéro.
export function ClientDetailTabs({ list }: { list: ContractsList }) {
  return (
    <Tabs
      value={list.tab}
      onValueChange={(value) => list.setTab(value as ClientTab)}
      className="min-w-0 gap-4"
    >
      <TabsList
        aria-label={CLIENT.detail.tabs.label}
        className="h-auto w-full justify-start gap-2 overflow-x-auto bg-transparent p-0 sm:w-fit"
      >
        {CLIENT_TABS.map((tab) => (
          <TabsTrigger key={tab} value={tab} className={TRIGGER_CLASS_NAME}>
            {CLIENT.detail.tabs[tab]}
          </TabsTrigger>
        ))}
      </TabsList>

      {CLIENT_TABS.map((tab) => (
        <TabsContent key={tab} value={tab}>
          {list.kind === null ? (
            <FilesPanel tab={tab} />
          ) : (
            <ContractsPanel list={list} />
          )}
        </TabsContent>
      ))}
    </Tabs>
  )
}
