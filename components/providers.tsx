"use client"

import { QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { MotionConfig } from "motion/react"
import { NuqsAdapter } from "nuqs/adapters/next/app"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { InstallAppProvider } from "@/components/shared/Pwa/install-app-provider"
import { Toaster } from "@/components/ui/toast"
import { ThemeProvider } from "@/components/theme-provider"
import { getQueryClient } from "@/lib/query-client"

export function Providers({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient()

  return (
    <QueryClientProvider client={queryClient}>
      <NuqsAdapter>
        {/* `user` : Motion désactive les animations de mouvement (translation, échelle,
            rotation) pour qui a choisi « réduire les animations » dans son système. */}
        <MotionConfig reducedMotion="user">
          <ThemeProvider>
            {/* Sous QueryClientProvider et nuqs : le contenu d'une fenêtre y retrouve leurs
                contextes (un formulaire appelle une mutation, une liste lit l'URL). */}
            {/* Capte `beforeinstallprompt` (une seule fois, au chargement) pour le bouton « Installer le
                MDT » de « Mon profil ». */}
            <InstallAppProvider>
              <ModalProvider>{children}</ModalProvider>
            </InstallAppProvider>
            <Toaster />
          </ThemeProvider>
        </MotionConfig>
      </NuqsAdapter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
