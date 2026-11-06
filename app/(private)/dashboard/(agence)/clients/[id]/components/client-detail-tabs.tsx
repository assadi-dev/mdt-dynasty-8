"use client"

import {
  FileTextIcon,
  FolderOpenIcon,
  LockIcon,
  SearchXIcon,
  UploadIcon,
} from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CLIENT } from "@/constants/client"
import { CLIENT_CONTRACT } from "@/constants/client-contract"

import type { useClientContractsList } from "../hooks/use-client-contracts-list"
import { CLIENT_VIEWS, type ClientView } from "../types/contract"
import { isContractMode } from "../services/client-contracts.utils"
import { ContractBento } from "./card/contract-bento"
import { ContractsToolbar } from "./contracts-toolbar"

// Onglets de la maquette : pastilles sans conteneur, l'onglet ouvert sur fond or léger.
const TRIGGER_CLASS_NAME =
  "h-auto flex-none rounded-[10px] px-4 py-[9px] text-[13px] font-medium text-lux-muted hover:text-lux-cream data-active:bg-lux-gold/16 data-active:font-semibold data-active:text-lux-gold dark:text-lux-muted dark:hover:text-lux-cream dark:data-active:border-transparent dark:data-active:bg-lux-gold/16 dark:data-active:text-lux-gold"

type ContractsList = ReturnType<typeof useClientContractsList>

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xl font-bold text-lux-cream">{children}</h2>
}

// Ce que dit la liste du type choisi : tous les contrats, les locations, les ventes ou un type de bien (le
// nom du type, relu dans la liste des types).
function toKindCopy(list: ContractsList) {
  const { kind } = list
  if (!kind) {
    return { label: CLIENT_CONTRACT.list.all, empty: CLIENT_CONTRACT.empty.all }
  }
  if (isContractMode(kind)) {
    return {
      label: CLIENT_CONTRACT.list[kind],
      empty: CLIENT_CONTRACT.empty[kind],
    }
  }
  const name =
    list.propertyTypes.find((type) => type.id === kind)?.name ??
    CLIENT_CONTRACT.list.unknownType
  return {
    label: CLIENT_CONTRACT.list.propertyType(name),
    empty: CLIENT_CONTRACT.empty.propertyType,
  }
}

// La vue Contrats : le titre, la barre de filtres (recherche, type, tri, statut) et la grille bento. Sans le droit
// de lire les locations et ventes, un état « non accessible » : l'API refuserait.
function ContractsPanel({ list }: { list: ContractsList }) {
  const copy = toKindCopy(list)

  if (!list.canReadContracts) {
    return (
      <div className="flex flex-col gap-4">
        <SectionTitle>{CLIENT.detail.tabs.contracts}</SectionTitle>
        <ListEmpty
          icon={LockIcon}
          title={CLIENT_CONTRACT.forbidden.title}
          description={CLIENT_CONTRACT.forbidden.description}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <SectionTitle>{CLIENT.detail.tabs.contracts}</SectionTitle>
      <ContractsToolbar list={list} />
      <ContractBento
        contracts={list.contracts}
        label={copy.label}
        isPending={list.isPending}
        isRefetching={list.isRefetching}
        isError={list.isError}
        onRetry={() => list.refetch()}
        empty={
          list.isFiltered ? (
            <ListEmpty
              icon={SearchXIcon}
              title={CLIENT_CONTRACT.empty.searchTitle}
              description={CLIENT_CONTRACT.empty.searchDescription}
              actionLabel={CLIENT_CONTRACT.search.reset}
              onAction={list.resetFilters}
            />
          ) : (
            <ListEmpty
              icon={FileTextIcon}
              title={copy.empty.title}
              description={copy.empty.description}
            />
          )
        }
      />
    </div>
  )
}

// La vue Documents liste des fichiers : pas de feature de stockage pour l'instant, donc un état vide.
// Le bouton or « Ajouter un fichier » est celui de la maquette (le seul de la fiche) ; il est réservé
// à qui peut modifier le client. Sans stockage, il ne fait rien pour l'instant : l'envoi (Uppy, puis
// la feature `storage/`) s'y branchera.
function DocumentsPanel({ canUpdate }: { canUpdate: boolean }) {
  const { files } = CLIENT.detail

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle>{CLIENT.detail.tabs.documents}</SectionTitle>
        {canUpdate ? (
          <Button
            type="button"
            className="h-[34px] gap-2 rounded-[10px] px-3.5 text-[13px] font-semibold"
          >
            <UploadIcon className="size-[15px]" />
            {files.addFile}
          </Button>
        ) : null}
      </div>
      <ListEmpty
        icon={FolderOpenIcon}
        title={CLIENT.detail.files.title}
        description={CLIENT.detail.files.description}
      />
    </div>
  )
}

// Le panneau de droite de la fiche : les deux onglets, Contrats et Documents (dans l'URL,
// `?view=`), et le panneau de l'onglet ouvert. Le panneau d'un onglet qu'on quitte est démonté : sa
// recherche repart de zéro.
export function ClientDetailTabs({
  list,
  canUpdate,
}: {
  list: ContractsList
  canUpdate: boolean
}) {
  return (
    <Tabs
      value={list.view}
      onValueChange={(value) => list.setView(value as ClientView)}
      className="min-w-0 gap-4"
    >
      {/* Sur un écran étroit, la barre défile à l'horizontale, sans ascenseur visible. `overflow-y-hidden` est explicite :
          `overflow-x-auto` seul ferait passer l'axe vertical en `auto`, et le soulignement masqué des onglets (qui dépasse de
          la barre) y ferait apparaître un défilement vertical. */}
      <TabsList
        aria-label={CLIENT.detail.tabs.label}
        className="h-auto w-full scrollbar-none justify-start gap-2 overflow-x-auto overflow-y-hidden bg-transparent p-0 sm:w-fit [&::-webkit-scrollbar]:hidden"
      >
        {CLIENT_VIEWS.map((view) => (
          <TabsTrigger key={view} value={view} className={TRIGGER_CLASS_NAME}>
            {CLIENT.detail.tabs[view]}
          </TabsTrigger>
        ))}
      </TabsList>

      {CLIENT_VIEWS.map((view) => (
        <TabsContent key={view} value={view}>
          {view === "contracts" ? (
            <ContractsPanel list={list} />
          ) : (
            <DocumentsPanel canUpdate={canUpdate} />
          )}
        </TabsContent>
      ))}
    </Tabs>
  )
}
