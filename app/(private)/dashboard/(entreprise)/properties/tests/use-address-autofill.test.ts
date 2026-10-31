import { renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import type { GtaPosition } from "@/components/shared/Map/gta-coordinates"
import { findGtaAddress } from "@/components/shared/Map/gta-places"

import { useAddressAutofill } from "../hooks/use-address-autofill"

// L'adresse d'une position, sans charger les rues : la première coordonnée choisit le lieu.
vi.mock("@/components/shared/Map/gta-places", () => ({
  findGtaAddress: vi.fn(async ([x]: GtaPosition) =>
    x < 0
      ? "Prosperity St, Del Perro"
      : x < 1000
        ? "Power St, Pillbox Hill"
        : ""
  ),
}))

const DEL_PERRO: GtaPosition = [-1265.42, -812.77]
const PILLBOX: GtaPosition = [-75 + 100, -818]
const SEA: GtaPosition = [5000, -4000]

function setup(initial: { position: GtaPosition | null; address: string }) {
  const onFill = vi.fn()
  const view = renderHook(
    (props: { position: GtaPosition | null; address: string }) =>
      useAddressAutofill({ ...props, onFill }),
    { initialProps: initial }
  )
  return { onFill, ...view }
}

// Laisse passer la recherche (une promesse) sans rien attendre de précis.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
  vi.mocked(findGtaAddress).mockClear()
})

describe("useAddressAutofill", () => {
  test("adresse vide : la position la remplit", async () => {
    const { onFill } = setup({ position: DEL_PERRO, address: "" })

    await waitFor(() =>
      expect(onFill).toHaveBeenCalledWith("Prosperity St, Del Perro")
    )
  })

  test("sans position, rien n'est cherché", async () => {
    const { onFill } = setup({ position: null, address: "" })

    await settle()
    expect(findGtaAddress).not.toHaveBeenCalled()
    expect(onFill).not.toHaveBeenCalled()
  })

  test("une adresse tapée à la main n'est jamais remplacée", async () => {
    const { onFill, rerender } = setup({
      position: DEL_PERRO,
      address: "4 Vespucci Boulevard, Del Perro",
    })
    rerender({ position: PILLBOX, address: "4 Vespucci Boulevard, Del Perro" })

    await settle()
    expect(findGtaAddress).not.toHaveBeenCalled()
    expect(onFill).not.toHaveBeenCalled()
  })

  test("l'adresse proposée suit le repère tant qu'on n'y touche pas", async () => {
    const { onFill, rerender } = setup({ position: DEL_PERRO, address: "" })
    await waitFor(() => expect(onFill).toHaveBeenCalledTimes(1))

    // Le formulaire a pris l'adresse proposée ; le repère bouge.
    rerender({ position: PILLBOX, address: "Prosperity St, Del Perro" })

    await waitFor(() =>
      expect(onFill).toHaveBeenLastCalledWith("Power St, Pillbox Hill")
    )
  })

  test("l'adresse proposée, retouchée à la main, n'est plus remplacée", async () => {
    const { onFill, rerender } = setup({ position: DEL_PERRO, address: "" })
    await waitFor(() => expect(onFill).toHaveBeenCalledTimes(1))

    rerender({ position: PILLBOX, address: "12 Prosperity St, Del Perro" })

    await settle()
    expect(onFill).toHaveBeenCalledTimes(1)
  })

  test("taper dans l'adresse ne relance pas de recherche : seul le repère compte", async () => {
    const { rerender } = setup({ position: DEL_PERRO, address: "" })
    await waitFor(() => expect(findGtaAddress).toHaveBeenCalledTimes(1))

    rerender({ position: DEL_PERRO, address: "1" })
    rerender({ position: DEL_PERRO, address: "12" })

    await settle()
    expect(findGtaAddress).toHaveBeenCalledTimes(1)
  })

  test("en mer, rien n'est proposé : le champ garde ce qu'il a", async () => {
    const { onFill } = setup({ position: SEA, address: "" })

    await waitFor(() => expect(findGtaAddress).toHaveBeenCalled())
    await settle()
    expect(onFill).not.toHaveBeenCalled()
  })

  test("un point choisi sur la carte remplace même une adresse tapée à la main", async () => {
    const { result, onFill } = setup({
      position: DEL_PERRO,
      address: "4 Vespucci Boulevard, Del Perro",
    })
    await settle()
    expect(onFill).not.toHaveBeenCalled()

    result.current(PILLBOX)

    await waitFor(() =>
      expect(onFill).toHaveBeenCalledWith("Power St, Pillbox Hill")
    )
  })

  test("après un choix sur la carte, l'adresse suit les coordonnées tapées", async () => {
    const { result, onFill, rerender } = setup({
      position: DEL_PERRO,
      address: "4 Vespucci Boulevard, Del Perro",
    })
    result.current(DEL_PERRO)
    await waitFor(() => expect(onFill).toHaveBeenCalledTimes(1))

    // Le formulaire a pris l'adresse ; on tape d'autres coordonnées.
    rerender({ position: PILLBOX, address: "Prosperity St, Del Perro" })

    await waitFor(() =>
      expect(onFill).toHaveBeenLastCalledWith("Power St, Pillbox Hill")
    )
  })

  test("en mer, un point choisi sur la carte ne vide pas l'adresse", async () => {
    const { result, onFill } = setup({ position: null, address: "Ma rue" })

    result.current(SEA)

    await waitFor(() => expect(findGtaAddress).toHaveBeenCalled())
    await settle()
    expect(onFill).not.toHaveBeenCalled()
  })
})
