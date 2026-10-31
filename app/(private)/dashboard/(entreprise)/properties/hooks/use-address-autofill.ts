"use client"

import { useEffect, useRef } from "react"

import type { GtaPosition } from "@/components/shared/Map/gta-coordinates"
import { findGtaAddress } from "@/components/shared/Map/gta-places"

// L'adresse proposée d'après la position du bien (« Prosperity St, Del Perro » : la rue et le
// quartier où tombe le repère, sans numéro). Deux cas :
// - la position change (coordonnées tapées à la main) : l'adresse est remplie si le champ est vide,
//   ou s'il contient encore la dernière adresse proposée ; une adresse tapée à la main reste ;
// - un point est choisi sur la carte (`fillFromMap`, que le hook renvoie) : l'adresse est remplacée,
//   même tapée à la main — choisir sur la carte, c'est désigner le lieu.
// Rien n'est proposé hors de toute rue et de tout quartier (en mer), ni si les données des rues ne
// se chargent pas.
export function useAddressAutofill({
  position,
  address,
  onFill,
}: {
  position: GtaPosition | null
  address: string
  onFill: (address: string) => void
}) {
  // La dernière adresse que ce hook a posée : tant que le champ la contient, elle suit le repère.
  const lastFilled = useRef<string | null>(null)
  const current = useRef({ address, onFill })
  useEffect(() => {
    current.current = { address, onFill }
  })

  const key = position?.join(",") ?? ""

  useEffect(() => {
    if (!position) return
    const typed = current.current.address.trim()
    if (typed && typed !== lastFilled.current) return

    let cancelled = false
    findGtaAddress(position)
      .then((found) => {
        if (cancelled || !found) return
        lastFilled.current = found
        current.current.onFill(found)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
    // `key` résume `position` : on ne cherche qu'au déplacement du repère, pas à chaque frappe dans
    // l'adresse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return function fillFromMap(target: GtaPosition) {
    findGtaAddress(target)
      .then((found) => {
        if (!found) return
        lastFilled.current = found
        current.current.onFill(found)
      })
      .catch(() => {})
  }
}
