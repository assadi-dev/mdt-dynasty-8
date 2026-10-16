import type { Metadata } from "next"

import { generateTitleMetadata, type PageProps } from "@/lib/page-metadata"

import { BrandMark } from "./components/brand-mark"
import { LoginForm } from "./components/form/login-form"
import { IntroStage } from "./components/intro-stage"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: "Connexion",
  })
}

// `data-intro` : prises de l'animation d'entrée (GSAP, `IntroStage`). Le formulaire
// s'anime lui-même avec Motion (`LoginForm`).
export default async function ConnexionPage({ searchParams }: PageProps) {
  const { callbackUrl } = await searchParams

  return (
    <IntroStage className="flex min-h-svh flex-col items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col items-center gap-8">
        <BrandMark />

        <section
          data-intro="card"
          className="w-full rounded-lg border border-lux-cream/12 bg-lux-surface-2 p-6 opacity-0 shadow-lux-nav sm:p-8"
        >
          <header className="mb-6 flex flex-col gap-1.5 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-lux-cream">
              Connexion
            </h1>
            <p className="text-sm text-lux-muted">
              Espace réservé aux employés de l&apos;agence.
            </p>
          </header>

          <LoginForm
            callbackUrl={
              typeof callbackUrl === "string" ? callbackUrl : undefined
            }
          />
        </section>

        <p
          data-intro="note"
          className="text-center text-xs text-lux-text-dim opacity-0"
        >
          Mot de passe oublié ? Contactez un responsable de l&apos;agence.
        </p>
      </div>
    </IntroStage>
  )
}
