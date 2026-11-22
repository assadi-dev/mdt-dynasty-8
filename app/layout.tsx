import type { Metadata, Viewport } from "next"
import { Cormorant_Garamond, Geist, Geist_Mono, Jost } from "next/font/google"

import "./globals.css"
import { Providers } from "@/components/providers"
import { ENV } from "@/core/env"
import {
  APP_DESCRIPTION,
  PWA_THEME_COLOR,
  PWA_THEME_COLOR_LIGHT,
} from "@/core/pwa"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { cn } from "cn"

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

// Thème lux (catalogue public) uniquement : titres (Cormorant) et le reste (Jost) — voir
// `maquette/design-tokens-v4.md` et `app/globals.css` (`font-lux` / `font-lux-body`). Le
// back-office garde Geist.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-lux",
})

const jost = Jost({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-lux-body",
})

// Titre par défaut : le nom de l'app seul. Chaque page ajoute le sien via
// generateTitleMetadata (pas de title.template, sinon le nom serait doublé).
// `metadataBase` rend absolues les adresses des images de partage (`opengraph-image.tsx`,
// `twitter-image.tsx`) : l'URL publique de l'app, celle que Better Auth connaît déjà.
// `openGraph` / `twitter` ne portent que ce qui vaut pour tout le site : le titre et la
// description de chaque page y sont repris par Next (une page qui définirait son propre
// `openGraph` remplacerait cet objet en entier).
export function generateMetadata(): Metadata {
  return {
    ...generateTitleMetadata({
      title: "",
      description: APP_DESCRIPTION,
    }),
    metadataBase: new URL(ENV.BETTER_AUTH_URL),
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: ENV.APP_NAME,
    },
    twitter: {
      card: "summary_large_image",
    },
  }
}

// Couleur de la barre du navigateur : le fond de la page, selon le mode de l'appareil (Ivoire en clair, encre en
// sombre). L'app installée garde celle du manifeste (le fond de son icône).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: PWA_THEME_COLOR_LIGHT },
    { media: "(prefers-color-scheme: dark)", color: PWA_THEME_COLOR },
  ],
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
        geist.variable,
        cormorant.variable,
        jost.variable
      )}
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
