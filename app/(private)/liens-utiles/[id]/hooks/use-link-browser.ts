"use client"

import { useEffect, useRef, useState } from "react"

// Un chargement de l'`iframe` qui suit de si près un clic sur Précédent ou Suivant est ce
// déplacement lui-même, pas une nouvelle navigation.
const TRAVERSAL_WINDOW_MS = 1500
// Toutes les combien de temps l'app regarde si le site a ajouté une page à l'historique.
const HISTORY_POLL_MS = 300

// L'historique du navigateur intégré. Précédent et Suivant parcourent l'historique du site
// affiché, celui des clics faits dans sa page : le navigateur le tient dans l'historique de la
// fenêtre, où chaque navigation d'une `iframe` s'ajoute. L'app ne peut pas le lire (le site est
// d'un autre domaine), elle ne fait que le parcourir et guetter son arrivée :
//  - une navigation qui recharge la page de l'`iframe` fait un événement `load` ;
//  - une navigation qui ne recharge rien (`history.pushState` d'une application React Router, Vue
//    Router…) ne fait pas de `load`, mais fait grandir `window.history.length` : l'app le sonde.
// Un site qui garde ses pages en mémoire sans toucher à l'historique (l'adresse ne change jamais) n'ajoute
// rien : il n'y a alors rien à remonter, et Précédent reste désactivé plutôt que de renvoyer hors de
// la page.
//  - Précédent n'est possible qu'une fois le site entré dans l'historique ; à la première page du site,
//    il revient alors à la page précédente de l'app, comme dans un navigateur ;
//  - Suivant n'est possible qu'après un Précédent, tant qu'aucune nouvelle navigation du site n'a
//    effacé les pages « devant » (les chargements de l'`iframe` le disent). Une navigation sans
//    chargement faite après un Précédent n'est pas vue : Suivant reste alors actif sans effet.
// Recharger rouvre l'adresse du lien : l'adresse de la page courante n'est pas lisible non plus.
// `active` : la page du site est affichée (pas de sonde sinon).
export function useLinkBrowser({ active }: { active: boolean }) {
  const [reloadKey, setReloadKey] = useState(0)
  const [forwardCount, setForwardCount] = useState(0)
  const [siteHasHistory, setSiteHasHistory] = useState(false)
  // Chargements de l'`iframe` courante : le premier est son ouverture, pas une navigation.
  const loadCount = useRef(0)
  // Longueur de l'historique à l'ouverture de l'`iframe` : au-delà, ce sont les pages du site.
  const baselineLength = useRef<number | null>(null)
  const traversedAt = useRef(0)

  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => {
      const baseline = baselineLength.current
      if (baseline !== null && window.history.length > baseline) {
        setSiteHasHistory(true)
      }
    }, HISTORY_POLL_MS)
    return () => clearInterval(timer)
  }, [active, reloadKey])

  const traverse = () => {
    traversedAt.current = Date.now()
  }

  return {
    // À poser sur `key` de l'`iframe` : la changer la rouvre.
    reloadKey,
    canGoBack: siteHasHistory,
    canGoForward: forwardCount > 0,

    // `onLoad` de l'`iframe`.
    onFrameLoad: () => {
      loadCount.current += 1
      if (loadCount.current === 1) {
        baselineLength.current = window.history.length
        return
      }
      if (Date.now() - traversedAt.current < TRAVERSAL_WINDOW_MS) return
      setForwardCount(0)
      setSiteHasHistory(true)
    },
    goBack: () => {
      traverse()
      setForwardCount((count) => count + 1)
      window.history.back()
    },
    goForward: () => {
      traverse()
      setForwardCount((count) => Math.max(count - 1, 0))
      window.history.forward()
    },
    reload: () => {
      loadCount.current = 0
      baselineLength.current = null
      setForwardCount(0)
      setSiteHasHistory(false)
      setReloadKey((key) => key + 1)
    },
  }
}
