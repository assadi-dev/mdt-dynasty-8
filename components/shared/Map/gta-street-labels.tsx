"use client"

import { useEffect, useState } from "react"
import { GeoJSON, useMap, useMapEvent, type GeoJSONProps } from "react-leaflet"

import { GTA_STREETS_MIN_ZOOM, GTA_STREETS_URL } from "./gta-coordinates"

// Les noms des rues, posés sur la carte à partir du zoom `GTA_STREETS_MIN_ZOOM` (en dessous, ils
// encombreraient la vue). Chaque rue est un polygone en coordonnées du jeu, invisible et sans clic
// (un clic doit atteindre la carte, qui y pose le repère) : seule son étiquette, au centre, se voit.
// Chargé seulement depuis `gta-map-view.tsx` (Leaflet).

// Les rues, telles que le fichier les donne (une `FeatureCollection` GeoJSON).
type Streets = GeoJSONProps["data"]

// Une seule requête pour toutes les cartes de la session. Un échec n'empêche pas la carte : elle
// reste sans noms de rues, et la prochaine carte réessaie.
let streets: Promise<Streets> | null = null

function loadStreets() {
  streets ??= fetch(GTA_STREETS_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`Rues : ${response.status}`)
      return response.json() as Promise<Streets>
    })
    .catch((error: unknown) => {
      streets = null
      throw error
    })
  return streets
}

// L'étiquette : texte sombre détouré de blanc, sans la bulle de Leaflet (fond, cadre, flèche).
const LABEL_CLASS =
  "border-0! bg-transparent! p-0! text-[11px] font-semibold whitespace-nowrap text-[#0c4a6e] shadow-none! [text-shadow:-1px_-1px_0_#fff,1px_-1px_0_#fff,-1px_1px_0_#fff,1px_1px_0_#fff] before:hidden!"

// Leaflet pose ses bulles au-dessus des repères (calque `tooltipPane`, 650) : les noms ont leur
// propre calque, sous celui des repères (`markerPane`, 600), pour que le repère du bien reste visible.
const PANE = "gta-streets"
const PANE_Z_INDEX = "550"

export function GtaStreetLabels() {
  const map = useMap()
  if (!map.getPane(PANE)) {
    const pane = map.createPane(PANE)
    pane.style.zIndex = PANE_Z_INDEX
    pane.style.pointerEvents = "none"
  }
  const [data, setData] = useState<Streets | null>(null)
  const [visible, setVisible] = useState(
    () => map.getZoom() >= GTA_STREETS_MIN_ZOOM
  )

  useEffect(() => {
    let cancelled = false
    loadStreets()
      .then((collection) => {
        if (!cancelled) setData(collection)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useMapEvent("zoomend", () =>
    setVisible(map.getZoom() >= GTA_STREETS_MIN_ZOOM)
  )

  if (!data || !visible) return null

  return (
    <GeoJSON
      data={data}
      interactive={false}
      style={{ opacity: 0, fillOpacity: 0 }}
      onEachFeature={(feature, layer) => {
        const name = feature.properties?.name
        if (typeof name !== "string" || !name) return
        layer.bindTooltip(name, {
          permanent: true,
          direction: "center",
          pane: PANE,
          className: LABEL_CLASS,
        })
      }}
    />
  )
}
