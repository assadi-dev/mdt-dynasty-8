import { BrandMark } from "./brand-mark"
import { IntroStage } from "./intro-stage"

// Habillage commun des pages d'authentification (connexion, création du premier Admin) :
// lueur, médaillon du logo, panneau titré, note de bas de page. L'entrée est animée par
// GSAP (`IntroStage`) via les attributs `data-intro` ; le formulaire passé en enfant
// s'anime lui-même avec Motion (`AnimatedForm`).
// À poser sous un layout `theme-lux`.
export function AuthShell({
  title,
  description,
  note,
  children,
}: {
  title: string
  description: string
  note?: string
  children: React.ReactNode
}) {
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
              {title}
            </h1>
            <p className="text-sm text-lux-muted">{description}</p>
          </header>

          {children}
        </section>

        {note && (
          <p
            data-intro="note"
            className="text-center text-xs text-lux-text-dim opacity-0"
          >
            {note}
          </p>
        )}
      </div>
    </IntroStage>
  )
}
