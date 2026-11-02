import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { ImageResponse } from "next/og"

import { APP_DESCRIPTION, APP_TAGLINE } from "@/core/pwa"

// Carte de partage du site (Open Graph et Twitter) : une villa des collines de Vinewood au
// crépuscule (`public/images/og-background.jpg`, déjà au format 1200×630), assombrie à gauche par
// un voile `lux-ink` pour que le logo blanc (`public/logo.png`, avec son texte : le nom doit se
// lire) et l'accroche ressortent. Rendue par `app/opengraph-image.tsx` et `app/twitter-image.tsx`,
// générée une fois au build (aucune donnée de requête).

export const OPEN_GRAPH_IMAGE = {
  alt: `${APP_DESCRIPTION} : villa contemporaine sur les collines de Vinewood au crépuscule`,
  size: { width: 1200, height: 630 },
  contentType: "image/png",
} as const

// Palette « lux » (`app/globals.css`) : satori ne lit pas les variables CSS.
const LUX = {
  ink: "11, 9, 8",
  gold: "#c9a24b",
  cream: "#f2ece1",
} as const

// Calque plein cadre : satori ne connaît pas `inset`.
const FULL_BLEED = { top: 0, left: 0, width: "100%", height: "100%" } as const

// Logo : 755×390 à l'origine.
const LOGO = { width: 420, height: Math.round((420 * 390) / 755) } as const

async function readAsDataUrl(publicPath: string, mimeType: string) {
  const file = await readFile(join(process.cwd(), "public", publicPath))
  return `data:${mimeType};base64,${file.toString("base64")}`
}

export async function renderOpenGraphImage() {
  const [background, logo] = await Promise.all([
    readAsDataUrl("images/og-background.jpg", "image/jpeg"),
    readAsDataUrl("logo.png", "image/png"),
  ])
  const { width, height } = OPEN_GRAPH_IMAGE.size

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          display: "flex",
          width: "100%",
          height: "100%",
          backgroundColor: `rgb(${LUX.ink})`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- satori ne rend que <img> */}
        <img
          src={background}
          alt=""
          width={width}
          height={height}
          style={{ position: "absolute", ...FULL_BLEED }}
        />

        {/* Voile : opaque à gauche (le logo), transparent sur la villa. */}
        <div
          style={{
            position: "absolute",
            ...FULL_BLEED,
            display: "flex",
            backgroundImage: `linear-gradient(90deg, rgba(${LUX.ink}, 0.9) 0%, rgba(${LUX.ink}, 0.84) 36%, rgba(${LUX.ink}, 0.55) 54%, rgba(${LUX.ink}, 0.15) 72%, rgba(${LUX.ink}, 0) 88%)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            ...FULL_BLEED,
            display: "flex",
            backgroundImage: `linear-gradient(0deg, rgba(${LUX.ink}, 0.5) 0%, rgba(${LUX.ink}, 0) 34%)`,
          }}
        />

        {/* Filet or du cadre. */}
        <div
          style={{
            position: "absolute",
            top: 24,
            right: 24,
            bottom: 24,
            left: 24,
            display: "flex",
            border: `1px solid ${LUX.gold}`,
            opacity: 0.45,
          }}
        />

        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            height: "100%",
            paddingLeft: 92,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- satori ne rend que <img> */}
          <img src={logo} alt="" width={LOGO.width} height={LOGO.height} />
          <div
            style={{
              display: "flex",
              width: 64,
              height: 2,
              marginTop: 40,
              marginLeft: 6,
              backgroundColor: LUX.gold,
            }}
          />
          <div
            style={{
              display: "flex",
              marginTop: 22,
              marginLeft: 6,
              fontSize: 24,
              letterSpacing: 5,
              textTransform: "uppercase",
              color: LUX.cream,
            }}
          >
            {APP_TAGLINE}
          </div>
        </div>
      </div>
    ),
    { width, height }
  )
}
