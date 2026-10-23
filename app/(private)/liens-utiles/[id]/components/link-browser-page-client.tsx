"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { usePageHeader } from "@/components/shared/DashboardLayout/hooks/use-page-header"
import { ListError } from "@/components/shared/ListStates/list-states"
import { NotFound } from "@/core/http/http-errors"
import { APP_PAGES } from "@/core/page-and-routes"
import { isInternalPath } from "@/features/links/dto/schema"

import { useFetchLink } from "../../hooks/use-fetch-link"
import { useFetchLinkFrame } from "../../hooks/use-fetch-link-frame"
import { isInsecureUrl, toDisplayUrl } from "../../services/links.utils"
import { useLinkBrowser } from "../hooks/use-link-browser"
import { BrowserBar } from "./browser/browser-bar"
import {
  BrowserBlocked,
  BrowserChecking,
  BrowserFrame,
} from "./browser/browser-viewport"
import { LinkBrowserSkeleton, LinkNotFound } from "./link-browser-states"

// Le navigateur intégré (maquette « Navigateur intégré ») : la page du lien dans une `iframe` qui
// occupe toute la place restante, sous une barre (Précédent, Suivant, Recharger, adresse en lecture
// seule, « Nouvel onglet »). Le titre du lien devient celui de la topbar (`usePageHeader`).
//
// Quatre cas, dans l'ordre :
//  - l'adresse commence par `http://` : refusée sans rien demander au serveur (`insecure`) ;
//  - le serveur vérifie les en-têtes du site (`GET /link/[id]/frame`) : « Vérification… » ;
//  - le site refuse l'affichage (`refused`) : message et « Ouvrir dans un nouvel onglet » ;
//  - sinon la page s'affiche. Un site que le serveur n'a pas pu joindre (`unreachable`) ou une
//    vérification en échec s'essaient quand même : le navigateur, lui, peut y arriver.
export function LinkBrowserPageClient({ id }: { id: string }) {
  const { data: link, isPending, isError, error, refetch } = useFetchLink(id)
  const router = useRouter()
  // Un lien qui est une page de l'application ne s'ouvre pas ici : on y va directement (la carte le
  // fait déjà ; ceci couvre une adresse `/liens-utiles/[id]` ouverte à la main ou gardée en favori).
  const isInternal = link ? isInternalPath(link.url) : false
  const isInsecure = link ? isInsecureUrl(link.url) : false
  const frame = useFetchLinkFrame(
    id,
    link !== undefined && !isInsecure && !isInternal
  )
  const internalHref = isInternal ? link?.url : undefined
  useEffect(() => {
    if (internalHref) router.replace(internalHref)
  }, [internalHref, router])

  usePageHeader(
    link
      ? {
          title: link.title,
          subtitle: link.description || toDisplayUrl(link.url),
          parentHref: APP_PAGES.links.path,
        }
      : null
  )

  const status = isInsecure
    ? "insecure"
    : frame.isPending
      ? "checking"
      : frame.isError
        ? "unreachable"
        : frame.data.status
  const isPageShown =
    link !== undefined && (status === "embeddable" || status === "unreachable")
  const browser = useLinkBrowser({ active: isPageShown })

  if (isPending || isInternal) return <LinkBrowserSkeleton />
  if (isError) {
    return error instanceof NotFound ? (
      <LinkNotFound />
    ) : (
      <ListError onRetry={() => refetch()} />
    )
  }

  return (
    <div className="flex min-h-[480px] flex-1 flex-col overflow-hidden rounded-xl border border-lux-cream/12 bg-lux-surface-1">
      <BrowserBar
        url={link.url}
        isInsecure={isInsecure}
        isPageShown={isPageShown}
        canGoBack={browser.canGoBack}
        canGoForward={browser.canGoForward}
        onBack={browser.goBack}
        onForward={browser.goForward}
        onReload={browser.reload}
      />
      {isPageShown ? (
        <BrowserFrame
          url={link.url}
          reloadKey={browser.reloadKey}
          onLoad={browser.onFrameLoad}
        />
      ) : status === "checking" ? (
        <BrowserChecking />
      ) : (
        <BrowserBlocked
          reason={status === "insecure" ? "insecure" : "refused"}
          url={link.url}
        />
      )}
    </div>
  )
}
