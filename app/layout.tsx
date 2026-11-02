import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"

import "./globals.css"
import { Providers } from "@/components/providers"
import { APP_DESCRIPTION, PWA_THEME_COLOR } from "@/core/pwa"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { cn } from "cn"

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

// Titre par défaut : le nom de l'app seul. Chaque page ajoute le sien via
// generateTitleMetadata (pas de title.template, sinon le nom serait doublé).
export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: "",
    description: APP_DESCRIPTION,
  })
}

// Couleur de la barre du navigateur et de l'app installée (même fond que l'icône).
export const viewport: Viewport = {
  themeColor: PWA_THEME_COLOR,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        geist.variable
      )}
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
