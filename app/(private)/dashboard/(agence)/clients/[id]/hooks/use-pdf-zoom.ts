"use client"

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"

import {
  clampPdfZoom,
  PDF_ZOOM,
  stepPdfZoom,
} from "../services/client-documents.utils"

type Point = { x: number; y: number }

// Un cran de molette (deltaY ≈ 100) zoome d'environ 28 % ; un pincement de pavé tactile envoie de petits deltas, le
// zoom suit en douceur.
const WHEEL_SENSITIVITY = 0.0025

// Le zoom du lecteur PDF, avec tout ce qui le pilote :
//  - les boutons (`zoomIn`, `zoomOut`, `fit`) et le clavier (appelés par le lecteur) ;
//  - Ctrl / ⌘ + molette, qui est aussi le pincement du pavé tactile : le zoom suit le curseur ;
//  - le pincement à deux doigts sur un écran tactile : pendant le geste, la page est seulement agrandie par CSS
//    (`transform: scale`, instantané), puis redessinée à la bonne netteté d'un coup quand les doigts se lèvent.
// Quel que soit le chemin, le point visé (le centre de la fenêtre, le curseur, le milieu des doigts) reste sous le
// regard : on corrige le défilement après le rendu (`useLayoutEffect`). `scroller` est la zone qui défile,
// `content` la couche qu'on agrandit pendant le pincement.
export function usePdfZoom(
  scroller: HTMLElement | null,
  content: HTMLElement | null
) {
  const [zoom, setZoom] = useState<number>(PDF_ZOOM.initial)
  // Le zoom voulu, à jour dès l'événement (le rendu suivant vient après) : plusieurs crans de molette dans la même
  // image se cumulent au lieu de repartir du même zoom.
  const latest = useRef<number>(PDF_ZOOM.initial)
  // Ce qu'il faut corriger au défilement après le rendu : de combien le contenu a grandi, autour de quel point.
  const anchor = useRef<{ ratio: number; x: number; y: number } | null>(null)

  const zoomTo = useCallback(
    (next: number, point?: Point) => {
      const target = clampPdfZoom(next)
      const previous = latest.current
      if (target === previous) return

      if (scroller) {
        const rect = scroller.getBoundingClientRect()
        anchor.current = {
          ratio: (anchor.current?.ratio ?? 1) * (target / previous),
          x: point ? point.x - rect.left : scroller.clientWidth / 2,
          y: point ? point.y - rect.top : scroller.clientHeight / 2,
        }
      }
      latest.current = target
      setZoom(target)
    },
    [scroller]
  )

  useLayoutEffect(() => {
    const current = anchor.current
    anchor.current = null
    if (!scroller || !current) return
    scroller.scrollTo({
      left: (scroller.scrollLeft + current.x) * current.ratio - current.x,
      top: (scroller.scrollTop + current.y) * current.ratio - current.y,
    })
  }, [zoom, scroller])

  useEffect(() => {
    if (!scroller) return

    function onWheel(event: WheelEvent) {
      if (!event.ctrlKey && !event.metaKey) return
      // Sans ceci, le navigateur zoomerait toute la page.
      event.preventDefault()
      zoomTo(latest.current * Math.exp(-event.deltaY * WHEEL_SENSITIVITY), {
        x: event.clientX,
        y: event.clientY,
      })
    }

    scroller.addEventListener("wheel", onWheel, { passive: false })
    return () => scroller.removeEventListener("wheel", onWheel)
  }, [scroller, zoomTo])

  useEffect(() => {
    if (!scroller || !content) return
    const layer = content
    const area = scroller

    let pinch: { distance: number; base: number; point: Point } | null = null
    let live = 1

    const spread = (touches: TouchList) =>
      Math.hypot(
        touches[0].clientX - touches[1].clientX,
        touches[0].clientY - touches[1].clientY
      )

    function onStart(event: TouchEvent) {
      if (event.touches.length !== 2) return
      const [a, b] = [event.touches[0], event.touches[1]]
      const point = {
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2,
      }
      const rect = area.getBoundingClientRect()
      pinch = { distance: spread(event.touches), base: latest.current, point }
      live = 1
      layer.style.transformOrigin = `${point.x - rect.left + area.scrollLeft}px ${point.y - rect.top + area.scrollTop}px`
    }

    function onMove(event: TouchEvent) {
      if (!pinch || event.touches.length !== 2 || pinch.distance === 0) return
      // Le geste est à nous : ni défilement ni zoom du navigateur pendant qu'on pince.
      event.preventDefault()
      const target = clampPdfZoom(
        pinch.base * (spread(event.touches) / pinch.distance)
      )
      live = target / pinch.base
      layer.style.transform = `scale(${live})`
    }

    function onEnd(event: TouchEvent) {
      if (!pinch || event.touches.length >= 2) return
      const { base, point } = pinch
      pinch = null
      layer.style.transform = ""
      layer.style.transformOrigin = ""
      if (live !== 1) zoomTo(base * live, point)
      live = 1
    }

    area.addEventListener("touchstart", onStart, { passive: true })
    area.addEventListener("touchmove", onMove, { passive: false })
    area.addEventListener("touchend", onEnd, { passive: true })
    area.addEventListener("touchcancel", onEnd, { passive: true })
    return () => {
      area.removeEventListener("touchstart", onStart)
      area.removeEventListener("touchmove", onMove)
      area.removeEventListener("touchend", onEnd)
      area.removeEventListener("touchcancel", onEnd)
    }
  }, [scroller, content, zoomTo])

  return {
    zoom,
    canZoomIn: zoom < PDF_ZOOM.max,
    canZoomOut: zoom > PDF_ZOOM.min,
    zoomIn: () => zoomTo(stepPdfZoom(latest.current, 1)),
    zoomOut: () => zoomTo(stepPdfZoom(latest.current, -1)),
    fit: () => zoomTo(PDF_ZOOM.initial),
  }
}
