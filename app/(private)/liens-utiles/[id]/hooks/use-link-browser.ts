"use client"

import { useRef, useState } from "react"

// Un chargement de l'`iframe` qui suit de si près un clic sur Précédent ou Suivant est ce
// déplacement lui-même, pas une nouvelle navigation.
const TRAVERSAL_WINDOW_MS = 1500

// L'historique du navigateur intégré. Précédent et Suivant parcourent l'historique du site
// affiché, celui des clics faits dans sa page : le navigateur le tient dans l'historique de la
// fenêtre, où chaque navigation d'une `iframe` s'ajoute. L'app ne peut pas le lire (le site est
// d'un autre domaine), elle ne fait que le parcourir.
//  - Précédent est toujours possible : à la première page du site, il revient à la page précédente
//    de l'app, comme dans un navigateur ;
//  - Suivant n'est possible qu'après un Précédent, tant qu'aucune nouvelle navigation du site n'a
//    effacé les pages « devant » (les chargements de l'`iframe` le disent).
// Recharger rouvre l'adresse du lien : l'adresse de la page courante n'est pas lisible non plus.
export function useLinkBrowser() {
  const [reloadKey, setReloadKey] = useState(0)
  const [forwardCount, setForwardCount] = useState(0)
  // Chargements de l'`iframe` courante : le premier est son ouverture, pas une navigation.
  const loadCount = useRef(0)
  const traversedAt = useRef(0)

  const traverse = () => {
    traversedAt.current = Date.now()
  }

  return {
    // À poser sur `key` de l'`iframe` : la changer la rouvre.
    reloadKey,
    canGoForward: forwardCount > 0,

    // `onLoad` de l'`iframe`.
    onFrameLoad: () => {
      loadCount.current += 1
      if (loadCount.current === 1) return
      if (Date.now() - traversedAt.current < TRAVERSAL_WINDOW_MS) return
      setForwardCount(0)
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
      setForwardCount(0)
      setReloadKey((key) => key + 1)
    },
  }
}
