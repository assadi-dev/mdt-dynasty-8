"use client"

import "leaflet/dist/leaflet.css"

import L from "leaflet"
import {
  HandIcon,
  LocateFixedIcon,
  MinusIcon,
  MouseIcon,
  PlusIcon,
} from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  ImageOverlay,
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet"

import { cn } from "@/lib/utils"

import {
  GTA_CRS_CONFIG,
  GTA_MAX_BOUNDS,
  GTA_MAX_ZOOM,
  GTA_MIN_ZOOM,
  GTA_ROXWOOD,
  GTA_TILE_BOUNDS,
  GTA_TILE_MAX_ZOOM,
  GTA_TILE_URL,
  toLatLng,
  toView,
  type GtaPosition,
  type GtaViewport,
} from "./gta-coordinates"
import { GtaMapButton } from "./gta-map-button"
import { GtaStreetLabels } from "./gta-street-labels"

// La carte Leaflet elle-même. Leaflet a besoin de `window` : ce fichier n'est chargé que dans le
// navigateur, par `GtaMap` (`next/dynamic`, `ssr: false`). Ne pas l'importer ailleurs.

export type GtaMapViewProps = {
  positions: readonly GtaPosition[]
  zoom?: number
  interactive?: boolean
  // La molette zoome-t-elle ? `true` (par défaut) ; `false` : jamais, elle fait défiler la page ;
  // `"modifier"` : seulement avec Ctrl ou ⌘ (une carte posée dans une page qui défile), et une
  // étiquette le dit, à partir de la largeur tablette.
  wheelZoom?: boolean | "modifier"
  // Un clic sur la carte : la position du jeu `[x, y]` du point cliqué, non arrondie.
  onSelect?: (position: GtaPosition) => void
  // La vue de départ (centre et zoom), à la place de celle que donnent les repères : une vue
  // enregistrée se réaffiche telle quelle.
  viewport?: GtaViewport
  // La vue de la carte (centre non arrondi et zoom) : au montage, puis après chaque déplacement,
  // zoom ou centrage, de l'utilisateur ou de la carte (elle suit un repère).
  onViewChange?: (viewport: GtaViewport) => void
  // Les boutons `+`, `−` et « Centrer sur le repère », dans un coin à droite.
  controls?: boolean
  controlsPosition?: "top" | "bottom"
  // Les noms des rues, à partir du zoom 3.
  streets?: boolean
}

// Repère « goutte » en SVG, couleur `lux-alert` (le repère rouge de la maquette). La classe
// remplace celle de Leaflet (`leaflet-div-icon`), qui pose un fond et un cadre blancs.
const PIN_ICON = L.divIcon({
  className: "text-danger drop-shadow-[0_2px_3px_rgb(0_0_0/0.45)]",
  html: `<svg width="28" height="38" viewBox="0 0 30 42" aria-hidden="true">
    <path d="M15 0C6.716 0 0 6.716 0 15c0 10.5 15 27 15 27s15-16.5 15-27C30 6.716 23.284 0 15 0z" fill="currentColor"/>
    <circle cx="15" cy="15" r="6" fill="#fff"/>
  </svg>`,
  iconSize: [28, 38],
  iconAnchor: [14, 38],
})

// Un CRS « plat » (pas de projection terrestre) dont la transformation cale les tuiles sur les
// coordonnées du jeu : un repère se pose avec `[y, x]` tels que le jeu les donne.
function createGtaCRS(): L.CRS {
  const { centerX, centerY, scaleX, scaleY } = GTA_CRS_CONFIG
  // `transformation` manque aux types de Leaflet, mais c'est bien elle que le CRS lit.
  return Object.assign({}, L.CRS.Simple, {
    transformation: new L.Transformation(scaleX, centerX, -scaleY, centerY),
  })
}

const GTA_CRS = createGtaCRS()

// Les props de `MapContainer` ne servent qu'au montage : quand les repères changent, la vue suit
// ici. Quand un repère seul se déplace, la carte ne bouge que s'il sort du cadre (et garde alors son
// zoom) : placer le repère au clic ne recentre pas la carte sous le pointeur. Sinon (premier repère,
// repère retiré, plusieurs repères), la vue est recalculée.
function FollowPositions({
  positions,
  zoom,
  keepInitialView,
}: Pick<GtaMapViewProps, "positions" | "zoom"> & {
  // Une vue de départ est donnée (`viewport`) : on ne la remplace pas au montage.
  keepInitialView: boolean
}) {
  const map = useMap()
  const view = toView(positions, zoom)
  const key = JSON.stringify(view)
  const previousCount = useRef(positions.length)
  const mounted = useRef(false)

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      if (keepInitialView) return
    }
    const count = positions.length
    const moved = count === 1 && previousCount.current === 1
    previousCount.current = count

    if (view.kind === "bounds") {
      map.fitBounds(view.bounds, { padding: [40, 40] })
    } else if (!moved) {
      map.setView(view.center, view.zoom)
    } else if (!map.getBounds().contains(view.center)) {
      map.panTo(view.center)
    }
    // `key` résume `view` : la vue ne bouge que si les repères ou le zoom changent vraiment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key])

  return null
}

// La vue de la carte, remontée à l'appelant : une fois au montage (le centrage de départ, sur le
// repère ou sur la vue enregistrée), puis à chaque fin de mouvement (`moveend`) — glisser, zoom,
// « Centrer sur le repère », mais aussi la carte qui suit un repère déplacé. Centre non arrondi.
// À poser AVANT `FollowPositions` dans la carte : ses effets passent en premier, si bien que
// `onViewChange` est à jour quand `FollowPositions` bouge la carte.
function ReportView({
  onViewChange,
}: {
  onViewChange: (viewport: GtaViewport) => void
}) {
  const map = useMap()
  const latest = useRef(onViewChange)
  useEffect(() => {
    latest.current = onViewChange
  })

  useEffect(() => {
    const report = () => {
      const { lat, lng } = map.getCenter()
      latest.current({ center: [lng, lat], zoom: map.getZoom() })
    }
    report()
    map.on("moveend", report)
    return () => {
      map.off("moveend", report)
    }
  }, [map])

  return null
}

// Leaflet ne suit que le redimensionnement de la fenêtre : une carte qui change de taille dans la
// page (elle remplit la hauteur restante, une erreur apparaît au-dessus) recalcule ses tuiles ici.
function TrackSize() {
  const map = useMap()

  useEffect(() => {
    // Absent de certains environnements (jsdom, dans les tests) : la carte suit alors la fenêtre seule.
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])

  return null
}

function SelectOnClick({
  onSelect,
}: {
  onSelect: (position: GtaPosition) => void
}) {
  useMapEvents({
    click: (event) => onSelect([event.latlng.lng, event.latlng.lat]),
  })
  return null
}

const LABELS = {
  zoomIn: "Zoomer",
  zoomOut: "Dézoomer",
  center: "Centrer sur le repère",
  // L'étiquette de `wheelZoom="modifier"`, selon l'appareil.
  hint: {
    mac: "⌘ + molette pour zoomer",
    other: "Ctrl + molette pour zoomer",
    touch: "Pincez pour zoomer",
  },
}

type Device = keyof typeof LABELS.hint

// L'appareil, pour le geste à indiquer : un écran tactile sans souris (tablette, iPad compris : il se
// dit « Mac »), un Mac, ou le reste (Windows, Linux).
function detectDevice(): Device {
  if (window.matchMedia?.("(pointer: coarse)").matches) return "touch"
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } })
      .userAgentData?.platform ?? navigator.platform
  return /mac/i.test(platform) ? "mac" : "other"
}

// La molette ne zoome qu'avec Ctrl ou ⌘ ; seule, elle fait défiler la page. Le pincement d'un
// trackpad arrive aussi en molette avec Ctrl : il zoome. L'écoute en capture passe avant celle de
// Leaflet (sur le même conteneur) et l'arrête quand il n'y a pas de touche.
function ModifierWheelZoom() {
  const map = useMap()

  useEffect(() => {
    const container = map.getContainer()
    const filter = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) event.stopImmediatePropagation()
    }
    container.addEventListener("wheel", filter, { capture: true })
    return () =>
      container.removeEventListener("wheel", filter, { capture: true })
  }, [map])

  return null
}

// L'étiquette qui dit comment zoomer (maquette : en bas à gauche, même habillage que les boutons).
// Masquée sous `md` : sur un téléphone, on pince sans qu'il faille le dire.
function ZoomHint() {
  const [device] = useState(detectDevice)
  const Icon = device === "touch" ? HandIcon : MouseIcon

  return (
    <p className="pointer-events-none absolute bottom-3 left-3 z-1000 hidden items-center gap-1.5 rounded-[9px] border border-foreground/18 bg-background/85 px-2.5 py-1.5 text-[11.5px] leading-3.5 font-medium text-foreground md:flex">
      <Icon aria-hidden="true" className="size-3.25 text-muted-foreground" />
      {LABELS.hint[device]}
    </p>
  )
}

// Les boutons de la maquette (34 px, fond `lux-ink` translucide, infobulle). Leaflet écoute les
// clics sur toute la carte : ceux des boutons ne doivent pas lui parvenir (ils placeraient le
// repère). « Centrer » ramène la vue sur le repère (ou les repères), au zoom courant ; grisé sans
// repère.
function MapControls({
  positions,
  position,
}: {
  positions: readonly GtaPosition[]
  position: "top" | "bottom"
}) {
  const map = useMap()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    L.DomEvent.disableClickPropagation(ref.current)
    L.DomEvent.disableScrollPropagation(ref.current)
  }, [])

  function center() {
    const view = toView(positions)
    if (view.kind === "bounds")
      map.fitBounds(view.bounds, { padding: [40, 40] })
    else map.setView(view.center, map.getZoom())
  }

  return (
    <div
      ref={ref}
      className={cn(
        "absolute right-3 z-1000 flex flex-col gap-1.5",
        position === "top" ? "top-3" : "bottom-3"
      )}
    >
      <GtaMapButton label={LABELS.zoomIn} onClick={() => map.zoomIn()}>
        <PlusIcon />
      </GtaMapButton>
      <GtaMapButton label={LABELS.zoomOut} onClick={() => map.zoomOut()}>
        <MinusIcon />
      </GtaMapButton>
      <GtaMapButton
        label={LABELS.center}
        onClick={center}
        disabled={positions.length === 0}
      >
        <LocateFixedIcon />
      </GtaMapButton>
    </div>
  )
}

export function GtaMapView({
  positions,
  zoom,
  interactive = true,
  wheelZoom = true,
  onSelect,
  viewport,
  onViewChange,
  controls = false,
  controlsPosition = "top",
  streets = true,
}: GtaMapViewProps) {
  // Seulement au montage : `MapContainer` ignore ensuite ces valeurs.
  const initial = useMemo(
    () =>
      viewport
        ? {
            kind: "center" as const,
            center: toLatLng(viewport.center),
            zoom: viewport.zoom,
          }
        : toView(positions, zoom),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  return (
    <MapContainer
      crs={GTA_CRS}
      center={initial.kind === "center" ? initial.center : undefined}
      zoom={initial.kind === "center" ? initial.zoom : undefined}
      bounds={initial.kind === "bounds" ? initial.bounds : undefined}
      minZoom={GTA_MIN_ZOOM}
      maxZoom={GTA_MAX_ZOOM}
      maxBounds={GTA_MAX_BOUNDS}
      maxBoundsViscosity={1}
      attributionControl={false}
      zoomControl={false}
      dragging={interactive}
      scrollWheelZoom={interactive && wheelZoom !== false}
      // Un double clic sert à placer le repère, pas à zoomer.
      doubleClickZoom={interactive && !onSelect}
      touchZoom={interactive}
      boxZoom={interactive}
      keyboard={interactive}
      // On vise un point : la croix plutôt que la main. Leaflet prend le focus au clic : pas de
      // contour du navigateur, le halo or du thème au clavier seulement (à l'intérieur : le cadre
      // coupe ce qui dépasse).
      className={cn(
        "size-full bg-transparent! outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
        onSelect && "cursor-crosshair!"
      )}
    >
      <TileLayer
        url={GTA_TILE_URL}
        bounds={GTA_TILE_BOUNDS}
        maxNativeZoom={GTA_TILE_MAX_ZOOM}
        noWrap
        tileSize={256}
      />
      {/* Sans clic (par défaut) : un clic sur Roxwood place le repère comme ailleurs. */}
      <ImageOverlay url={GTA_ROXWOOD.url} bounds={GTA_ROXWOOD.bounds} />
      {streets ? <GtaStreetLabels /> : null}
      {positions.map((position, index) => (
        <Marker
          key={`${index}:${position.join(",")}`}
          position={toLatLng(position)}
          icon={PIN_ICON}
          keyboard={false}
          interactive={false}
        />
      ))}
      {onViewChange ? <ReportView onViewChange={onViewChange} /> : null}
      <FollowPositions
        positions={positions}
        zoom={zoom}
        keepInitialView={viewport !== undefined}
      />
      <TrackSize />
      {interactive && wheelZoom === "modifier" ? (
        <>
          <ModifierWheelZoom />
          <ZoomHint />
        </>
      ) : null}
      {onSelect ? <SelectOnClick onSelect={onSelect} /> : null}
      {controls ? (
        <MapControls positions={positions} position={controlsPosition} />
      ) : null}
    </MapContainer>
  )
}
