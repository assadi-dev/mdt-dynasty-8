import type { MetadataRoute } from "next"

import { ENV } from "@/core/env"
import { APP_PAGES } from "@/core/page-and-routes"
import {
  APP_DESCRIPTION,
  PWA_BACKGROUND_COLOR,
  PWA_ICONS,
  PWA_SCREENSHOTS,
  PWA_SHORT_NAME,
  PWA_THEME_COLOR,
} from "@/core/pwa"

// Manifest de la PWA, servi à `/manifest.webmanifest` (Next ajoute le <link> lui-même).
// L'app installée s'ouvre sur le tableau de bord : c'est l'outil des employés ; sans
// session, le proxy renvoie vers la connexion.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: ENV.APP_NAME,
    short_name: PWA_SHORT_NAME,
    description: APP_DESCRIPTION,
    lang: "fr",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "minimal-ui", "fullscreen"],
    orientation: "any",
    background_color: PWA_BACKGROUND_COLOR,
    theme_color: PWA_THEME_COLOR,
    categories: ["business", "productivity", "games"],
    icons: [
      {
        src: PWA_ICONS.favicon,
        sizes: "any",
        type: "image/x-icon",
      },
      {
        src: PWA_ICONS.icon16,
        sizes: "16x16",
        type: "image/png",
        purpose: "any",
      },
      {
        src: PWA_ICONS.icon32,
        sizes: "32x32",
        type: "image/png",
        purpose: "any",
      },
      {
        src: PWA_ICONS.icon144,
        sizes: "144x144",
        type: "image/png",
        purpose: "any",
      },
      {
        src: PWA_ICONS.icon180,
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
      {
        src: PWA_ICONS.icon192,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: PWA_ICONS.icon512,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: PWA_ICONS.maskable512,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    // Fenêtre d'installation enrichie (Chrome) : au moins une capture `wide` (bureau) et une
    // `narrow` (mobile).
    screenshots: [
      {
        src: PWA_SCREENSHOTS.wide.src,
        sizes: PWA_SCREENSHOTS.wide.sizes,
        type: "image/webp",
        form_factor: "wide",
        label: "Tableau de bord de l'agence sur ordinateur",
      },
      {
        src: PWA_SCREENSHOTS.narrow.src,
        sizes: PWA_SCREENSHOTS.narrow.sizes,
        type: "image/webp",
        form_factor: "narrow",
        label: "Tableau de bord de l'agence sur mobile",
      },
    ],
  }
}
