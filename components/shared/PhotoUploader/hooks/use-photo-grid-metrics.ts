"use client"

import { useCallback, useSyncExternalStore } from "react"

// Les largeurs (en px) des colonnes d'une grille, lues dans `grid-template-columns` tel que le navigateur le résout
// (« 176px 176px 176px 176px », une valeur par colonne réellement tracée, même pour un `repeat(auto-fill, …)`). Sans
// grille (`none`, ou un navigateur qui ne calcule rien, comme jsdom) : aucune.
export function parseTracks(template: string): number[] {
  return template
    .split(/\s+/)
    .map((track) => Number.parseFloat(track))
    .filter((width) => Number.isFinite(width))
}

// L'espace entre deux colonnes quand elles se répartissent toute la largeur (`justify-content: space-between`) : ce qui
// reste une fois les colonnes posées, partagé entre les intervalles. `null` pour une seule colonne (rien à partager).
export function spreadGap(
  tracks: readonly number[],
  width: number
): number | null {
  if (tracks.length < 2) return null
  const used = tracks.reduce((sum, track) => sum + track, 0)
  return Math.max(0, (width - used) / (tracks.length - 1))
}

export type PhotoGridMetrics = {
  // Le nombre de colonnes tracées.
  columns: number
  // L'espace entre deux colonnes une fois la largeur répartie (px, au demi-pixel) ; `null` avec une seule colonne.
  gap: number | null
}

// Lit la grille : ses colonnes et leur espacement. `null` quand elle n'est pas mesurable.
function readMetrics(grid: HTMLElement): PhotoGridMetrics | null {
  const style = getComputedStyle(grid)
  const tracks = parseTracks(style.gridTemplateColumns)
  if (tracks.length === 0) return null
  const padding =
    (Number.parseFloat(style.paddingLeft) || 0) +
    (Number.parseFloat(style.paddingRight) || 0)
  const gap = spreadGap(tracks, grid.clientWidth - padding)
  // Au demi-pixel : le navigateur arrondit, et une valeur qui ne bouge pas ne relance aucun rendu.
  return {
    columns: tracks.length,
    gap: gap === null ? null : Math.round(gap * 2) / 2,
  }
}

// Un instantané est un texte (« 4|34.5 ») : une valeur primitive que `useSyncExternalStore` compare sans en créer
// une nouvelle à chaque lecture.
const NOT_MEASURED = ""

function toSnapshot(metrics: PhotoGridMetrics | null) {
  return metrics ? `${metrics.columns}|${metrics.gap ?? ""}` : NOT_MEASURED
}

// Combien de colonnes la grille de la galerie trace-t-elle, et quel espace les sépare ? Mesuré sur la grille **réelle**
// (`grid`, l'élément) : les colonnes viennent du CSS (`repeat(auto-fill, 11rem)` dans le back-office : autant de colonnes de
// 11 rem que la largeur en laisse passer), pas d'un seuil d'écran, donc la galerie suit la place dont elle dispose, pas la
// fenêtre. Relu à chaque changement de taille de la grille.
//
// `useSyncExternalStore` : la mesure est faite dès le montage, **avant** que le navigateur ne peigne (React relit
// l'instantané et refait le rendu aussitôt) ; sans cela, la galerie s'afficherait un instant avec le nombre de photos de
// départ avant de passer au bon.
//
// - `enabled` : sans lui, rien n'est mesuré (la galerie garde sa taille de page fixe) ;
// - `fallbackColumns` : le nombre de colonnes tant que la grille n'est pas mesurée (avant le montage, ou sans mise en page :
//   jsdom, rendu serveur), et si elle ne l'est jamais.
export function usePhotoGridMetrics(
  grid: HTMLElement | null,
  { enabled, fallbackColumns }: { enabled: boolean; fallbackColumns: number }
): PhotoGridMetrics {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!grid || typeof ResizeObserver === "undefined") return () => {}
      const observer = new ResizeObserver(onChange)
      observer.observe(grid)
      return () => observer.disconnect()
    },
    [grid]
  )

  const snapshot = useSyncExternalStore(
    subscribe,
    () => (enabled && grid ? toSnapshot(readMetrics(grid)) : NOT_MEASURED),
    () => NOT_MEASURED
  )

  if (snapshot === NOT_MEASURED) {
    return { columns: fallbackColumns, gap: null }
  }
  const [columns, gap] = snapshot.split("|")
  return { columns: Number(columns), gap: gap === "" ? null : Number(gap) }
}
