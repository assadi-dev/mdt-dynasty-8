"use client"

import { FileTextIcon, LockIcon, SearchXIcon } from "lucide-react"

import { ListEmpty } from "@/components/shared/ListStates/list-states"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CLIENT } from "@/constants/client"
import { CLIENT_CONTRACT } from "@/constants/client-contract"

import type { useClientContractsList } from "../hooks/use-client-contracts-list"
import type { useClientDocumentsList } from "../hooks/use-client-documents-list"
import { CLIENT_VIEWS, type ClientView } from "../types/contract"
import { isContractMode } from "../services/client-contracts.utils"
import { ContractBento } from "./card/contract-bento"
import { ContractsToolbar } from "./contracts-toolbar"
import { DocumentsPanel } from "./documents-panel"

// Onglets de la fiche : des pastilles dans un cadre arrondi (`TabsList`), l'onglet ouvert sur fond or léger. Sous `lg`,
// elles se partagent la largeur de la barre (`flex-1`) ; à partir de `lg`, elles gardent leur taille. Le cadre a le
// retrait du sélecteur de vue de la liste des biens (`PropertiesViewToggle` : `p-[3px]`, 2 px entre les boutons) et
// les pastilles, comme là-bas, un rayon concentrique : celui du cadre (`rounded-lg` = `--radius`) moins son retrait.
// `group-data-horizontal/tabs:h-auto` : `TabsList` fixe `h-8` à ce niveau de spécificité, qu'un simple `h-auto` ne bat pas (la barre
// serait restée à 32 px et aurait rogné les pastilles).
const TRIGGER_CLASS_NAME =
  "h-auto flex-1 rounded-[calc(var(--radius)-3px)] px-4 py-[9px] lg:flex-none text-[13px] font-medium text-muted-foreground hover:text-foreground data-active:bg-primary/16 data-active:font-semibold data-active:text-gold dark:text-muted-foreground dark:hover:text-foreground dark:data-active:border-transparent dark:data-active:bg-primary/16 dark:data-active:text-gold"

type ContractsList = ReturnType<typeof useClientContractsList>
type DocumentsList = ReturnType<typeof useClientDocumentsList>

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xl font-bold text-foreground">{children}</h2>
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

// Le panneau de droite de la fiche : les deux onglets, Contrats et Documents (dans l'URL,
// `?view=`), et le panneau de l'onglet ouvert. Le panneau d'un onglet qu'on quitte est démonté : sa
// recherche repart de zéro.
export function ClientDetailTabs({
  clientId,
  list,
  documents,
  canUpdateDocuments,
}: {
  clientId: string
  list: ContractsList
  documents: DocumentsList
  canUpdateDocuments: boolean
}) {
  return (
    <Tabs
      value={list.view}
      onValueChange={(value) => list.setView(value as ClientView)}
      className="min-w-0 gap-4"
    >
      {/* La barre prend toute la largeur disponible jusqu'à `lg`, puis se resserre autour des onglets. Sur un écran
          très étroit, elle défile à l'horizontale, sans ascenseur visible. `overflow-y-hidden` est explicite :
          `overflow-x-auto` seul ferait passer l'axe vertical en `auto`, et le soulignement masqué des onglets (qui dépasse de
          la barre) y ferait apparaître un défilement vertical. */}
      <TabsList
        aria-label={CLIENT.detail.tabs.label}
        className="h-auto w-full scrollbar-none justify-start gap-0.5 overflow-x-auto overflow-y-hidden rounded-lg border border-foreground/12 bg-transparent p-[3px] group-data-horizontal/tabs:h-auto lg:w-fit [&::-webkit-scrollbar]:hidden"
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
            <DocumentsPanel
              clientId={clientId}
              list={documents}
              canUpdateDocuments={canUpdateDocuments}
            />
          )}
        </TabsContent>
      ))}
    </Tabs>
  )
}
