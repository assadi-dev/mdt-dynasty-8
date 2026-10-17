"use client"

import { useContext, useEffect } from "react"

import { pageHeaderContext } from "../components/page-header-provider"
import type { PageHeader } from "../types/navigation"

// Une page dont le titre vient d'une donnée chargée (le nom d'un client) le donne à la topbar :
// titre, sous-titre et fil d'Ariane. `null` tant que la donnée charge : la topbar garde alors le
// titre de la route. L'en-tête disparaît avec la page. Sans effet hors du shell.
export function usePageHeader(header: PageHeader | null) {
  const setHeader = useContext(pageHeaderContext)?.setHeader
  const title = header?.title
  const subtitle = header?.subtitle
  const parentHref = header?.parentHref

  useEffect(() => {
    if (!setHeader || title === undefined) return
    setHeader({ title, subtitle, parentHref })
    return () => setHeader(null)
  }, [setHeader, title, subtitle, parentHref])
}
