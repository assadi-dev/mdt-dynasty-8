"use client"

import { createContext, useMemo, useState } from "react"

import type { PageHeader } from "../types/navigation"

type PageHeaderContextType = {
  header: PageHeader | null
  setHeader: (header: PageHeader | null) => void
}

// `null` hors du shell : `usePageHeader` n'a alors aucun effet.
export const pageHeaderContext = createContext<PageHeaderContextType | null>(
  null
)

// L'en-tête que la page courante fournit à la topbar (`usePageHeader`). Monté par le shell, qui
// porte la topbar et le contenu : la page écrit, la topbar lit.
export function PageHeaderProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [header, setHeader] = useState<PageHeader | null>(null)
  const value = useMemo(() => ({ header, setHeader }), [header])

  return (
    <pageHeaderContext.Provider value={value}>
      {children}
    </pageHeaderContext.Provider>
  )
}
