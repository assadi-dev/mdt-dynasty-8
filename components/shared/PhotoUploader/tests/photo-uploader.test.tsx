import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { PhotoUploader } from "../photo-uploader"
import type { PhotoItem, PhotoPageSize, PhotoUploaderLabels } from "../types"

// Swapy lit les positions de la page (absentes de jsdom) : on le remplace par un faux qui garde ses
// écouteurs, pour vérifier comment le composant l'utilise et le faire « glisser » à la main.
const swapy = vi.hoisted(() => {
  const instance = {
    onSwapStart: vi.fn(),
    onSwap: vi.fn(),
    onSwapEnd: vi.fn(),
    enable: vi.fn(),
    update: vi.fn(),
    destroy: vi.fn(),
  }
  return { instance, createSwapy: vi.fn(() => instance) }
})
vi.mock("swapy", () => ({ createSwapy: swapy.createSwapy }))

const LABELS: PhotoUploaderLabels = {
  dropTitle: "Cliquez ou glissez vos photos ici",
  dropPaste: "Vous pouvez aussi coller vos photos dans la zone",
  dropFormats: "JPG · PNG · 500 Ko maximum par photo",
  dropFull: "Maximum atteint",
  title: "Photos du bien",
  count: (count) => `${count} photo${count > 1 ? "s" : ""}`,
  reorderHint: "· glissez pour réordonner",
  previousPage: "Photos précédentes",
  nextPage: "Photos suivantes",
  cover: "Couverture",
  remove: (name) => `Retirer ${name}`,
  photo: (name, position, total) => `Photo ${position} sur ${total} : ${name}`,
  moved: (name, position, total) =>
    `${name} en position ${position} sur ${total}`,
  rejected: {
    type: (name) => `${name} : format refusé`,
    size: (name) => `${name} : trop lourde`,
    count: (name) => `${name} : maximum atteint`,
    duplicate: (name) => `${name} : déjà ajoutée`,
    other: (name) => `${name} : refusé`,
  },
  rejectedMore: (count) => `et ${count} autres`,
}

const RULES = {
  accept: ["image/jpeg", "image/png"],
  maxFileSize: 500 * 1024,
  maxFiles: 30,
}

function photo(name: string, type = "image/jpeg", size?: number) {
  const file = new File(["x".repeat(8)], name, { type })
  if (size !== undefined) Object.defineProperty(file, "size", { value: size })
  return file
}

// Le composant, avec une liste que le parent garde (comme le ferait un champ de formulaire).
function Harness({
  initial = [],
  maxFiles = RULES.maxFiles,
  // Une taille de page fixe : le nombre de photos par page selon l'écran a ses tests plus bas.
  pageSize = 6,
  onChange = vi.fn(),
}: {
  initial?: PhotoItem[]
  maxFiles?: number
  pageSize?: PhotoPageSize
  onChange?: (photos: PhotoItem[]) => void
}) {
  const [value, setValue] = useState<PhotoItem[]>(initial)
  return (
    <>
      <PhotoUploader
        {...RULES}
        maxFiles={maxFiles}
        pageSize={pageSize}
        value={value}
        onChange={(photos) => {
          setValue(photos)
          onChange(photos)
        }}
        labels={LABELS}
      />
      <div data-testid="order">{value.map((p) => p.name).join(",")}</div>
    </>
  )
}

const zone = () => screen.getByRole("button", { name: LABELS.dropTitle })
const order = () => screen.getByTestId("order").textContent
const drop = (...files: File[]) =>
  fireEvent.drop(zone(), { dataTransfer: { files } })

// La pastille « Couverture » est toujours dans chaque vignette (la structure ne doit pas changer d'une
// position à l'autre, voir `photo-tile.tsx`) : seule celle de la première est affichée.
const isCoverShown = (tile: HTMLElement) =>
  within(tile).getByText(LABELS.cover).classList.contains("inline-flex")
const tileAt = (name: string, position: number, total: number) =>
  screen.getByRole("group", {
    name: `Photo ${position} sur ${total} : ${name}`,
  })

// L'arbre des éléments HTML d'une vignette, comme Swapy le parcourt pour l'animer : il associe les
// éléments par rang, les noms de balise n'y changent rien.
function shape(element: Element): unknown {
  return [...element.children]
    .filter((child) => child instanceof HTMLElement)
    .map((child) => shape(child))
}

let urlCount = 0
const revoke = vi.fn()
beforeEach(() => {
  urlCount = 0
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: vi.fn(() => `blob:test/${++urlCount}`),
      revokeObjectURL: revoke,
    })
  )
})
afterEach(() => {
  revoke.mockClear()
  swapy.createSwapy.mockClear()
  Object.values(swapy.instance).forEach((fn) => fn.mockClear())
})

describe("PhotoUploader : le dépôt", () => {
  test("montre la zone avec ses textes, sans galerie tant qu'il n'y a pas de photo", () => {
    render(<Harness />)

    expect(screen.getByText(LABELS.dropPaste)).toBeInTheDocument()
    expect(screen.getByText(LABELS.dropFormats)).toBeInTheDocument()
    expect(screen.queryByText(LABELS.title)).not.toBeInTheDocument()
    expect(swapy.createSwapy).not.toHaveBeenCalled()
  })

  test("des photos déposées entrent dans la liste, dans l'ordre, avec leur nom et un aperçu local", async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)

    drop(photo("facade.jpg"), photo("salon.png", "image/png"))

    await waitFor(() => expect(order()).toBe("facade.jpg,salon.png"))
    const [added] = onChange.mock.lastCall![0]
    expect(added).toEqual({
      id: expect.any(String),
      name: "facade.jpg",
      url: "blob:test/1",
    })
    expect(screen.getByText("2 photos")).toBeInTheDocument()
  })

  test("la première photo porte la pastille Couverture, et elle seule", async () => {
    render(<Harness />)
    drop(photo("a.jpg"), photo("b.jpg"), photo("c.jpg"))

    await waitFor(() => expect(order()).toBe("a.jpg,b.jpg,c.jpg"))
    expect(isCoverShown(tileAt("a.jpg", 1, 3))).toBe(true)
    expect(isCoverShown(tileAt("b.jpg", 2, 3))).toBe(false)
    expect(isCoverShown(tileAt("c.jpg", 3, 3))).toBe(false)
  })

  test("un nouveau lot s'ajoute à la suite des photos déjà là", async () => {
    render(<Harness />)
    drop(photo("a.jpg"))
    await waitFor(() => expect(order()).toBe("a.jpg"))

    drop(photo("b.jpg"))
    await waitFor(() => expect(order()).toBe("a.jpg,b.jpg"))
  })

  test("le sélecteur de fichiers de la zone ajoute aussi des photos", async () => {
    const { container } = render(<Harness />)
    const input = container.querySelector<HTMLInputElement>("input[type=file]")!

    expect(input).toHaveAttribute("accept", "image/jpeg, image/png")
    expect(input).toBeInTheDocument()
    fireEvent.change(input, { target: { files: [photo("choisie.jpg")] } })

    await waitFor(() => expect(order()).toBe("choisie.jpg"))
  })

  test("coller des images dans la zone les ajoute ; coller du texte ne fait rien", async () => {
    render(<Harness />)

    fireEvent.paste(zone(), { clipboardData: { files: [] } })
    expect(order()).toBe("")

    fireEvent.paste(zone(), {
      clipboardData: { files: [photo("collee.png", "image/png")] },
    })
    await waitFor(() => expect(order()).toBe("collee.png"))
  })
})

describe("PhotoUploader : les refus", () => {
  test("un mauvais type et une photo trop lourde sont refusés, avec leur raison", async () => {
    render(<Harness />)

    drop(
      photo("animation.gif", "image/gif"),
      photo("lourde.jpg", "image/jpeg", 600 * 1024)
    )

    expect(
      await screen.findByText("animation.gif : format refusé")
    ).toBeInTheDocument()
    expect(screen.getByText("lourde.jpg : trop lourde")).toBeInTheDocument()
    expect(screen.getByRole("alert")).toBeInTheDocument()
    expect(order()).toBe("")
  })

  test("dans un lot mêlé, les bonnes photos passent et seules les mauvaises sont refusées", async () => {
    render(<Harness />)

    drop(photo("bonne.jpg"), photo("trop-lourde.png", "image/png", 700 * 1024))

    await waitFor(() => expect(order()).toBe("bonne.jpg"))
    expect(
      screen.getByText("trop-lourde.png : trop lourde")
    ).toBeInTheDocument()
  })

  test("pile 500 Ko passe", async () => {
    render(<Harness />)
    drop(photo("limite.jpg", "image/jpeg", 500 * 1024))
    await waitFor(() => expect(order()).toBe("limite.jpg"))
  })

  test("la même photo deux fois : la seconde est refusée comme doublon", async () => {
    render(<Harness />)
    const file = photo("a.jpg")

    drop(file)
    await waitFor(() => expect(order()).toBe("a.jpg"))
    drop(file)

    expect(await screen.findByText("a.jpg : déjà ajoutée")).toBeInTheDocument()
    expect(order()).toBe("a.jpg")
  })

  test("au plafond, les photos en trop sont refusées et la zone le dit", async () => {
    render(<Harness maxFiles={2} />)

    drop(photo("a.jpg"), photo("b.jpg"), photo("c.jpg"))

    await waitFor(() => expect(order()).toBe("a.jpg,b.jpg"))
    expect(screen.getByText("c.jpg : maximum atteint")).toBeInTheDocument()
    expect(screen.getByText(LABELS.dropFull)).toBeInTheDocument()
    expect(screen.queryByText(LABELS.dropPaste)).not.toBeInTheDocument()
    expect(zone()).toHaveAttribute("aria-disabled", "true")
  })

  test("au-delà de trois refus, les suivants sont comptés", async () => {
    render(<Harness />)

    drop(
      ...["1", "2", "3", "4", "5"].map((n) => photo(`${n}.gif`, "image/gif"))
    )

    expect(await screen.findByText("et 2 autres")).toBeInTheDocument()
    expect(screen.getAllByText(/format refusé/)).toHaveLength(3)
  })

  test("un nouveau lot efface les refus du précédent", async () => {
    render(<Harness />)
    drop(photo("animation.gif", "image/gif"))
    await screen.findByText("animation.gif : format refusé")

    drop(photo("bonne.jpg"))

    await waitFor(() => expect(order()).toBe("bonne.jpg"))
    expect(screen.queryByText(/format refusé/)).not.toBeInTheDocument()
  })
})

describe("PhotoUploader : la galerie", () => {
  const initial: PhotoItem[] = [
    { id: "a", name: "a.jpg", url: "blob:keep/a" },
    { id: "b", name: "b.jpg", url: "blob:keep/b" },
    { id: "c", name: "c.jpg", url: "https://cdn.example/c.jpg" },
  ]

  // Retirer une photo la fait d'abord rétrécir (Motion) : elle ne sort de la liste qu'à la fin de
  // l'animation, que les tests coupent.
  test("la croix retire la photo et libère son aperçu local", async () => {
    render(<Harness initial={initial} />)

    fireEvent.click(screen.getByRole("button", { name: "Retirer b.jpg" }))

    await waitFor(() => expect(order()).toBe("a.jpg,c.jpg"))
    expect(revoke).toHaveBeenCalledWith("blob:keep/b")
  })

  test("retirer la première donne la pastille Couverture à la suivante", async () => {
    render(<Harness initial={initial} />)

    fireEvent.click(screen.getByRole("button", { name: "Retirer a.jpg" }))

    await waitFor(() => expect(order()).toBe("b.jpg,c.jpg"))
    expect(isCoverShown(tileAt("b.jpg", 1, 2))).toBe(true)
    expect(isCoverShown(tileAt("c.jpg", 2, 2))).toBe(false)
  })

  test("retirer une photo à adresse distante ne libère rien", async () => {
    render(<Harness initial={initial} />)
    fireEvent.click(screen.getByRole("button", { name: "Retirer c.jpg" }))
    await waitFor(() => expect(order()).toBe("a.jpg,b.jpg"))
    expect(revoke).not.toHaveBeenCalled()
  })

  test("retirer la dernière photo fait disparaître la galerie", async () => {
    render(<Harness initial={[initial[0]]} />)
    fireEvent.click(screen.getByRole("button", { name: "Retirer a.jpg" }))

    await waitFor(() =>
      expect(screen.queryByText(LABELS.title)).not.toBeInTheDocument()
    )
    expect(swapy.instance.destroy).toHaveBeenCalled()
  })

  test("la croix est exclue du glissement, pas la vignette", () => {
    render(<Harness initial={initial} />)

    expect(
      screen.getByRole("button", { name: "Retirer a.jpg" })
    ).toHaveAttribute("data-swapy-no-drag")
    // L'élément que Swapy déplace enveloppe la vignette (Motion anime la vignette, pas lui).
    expect(
      screen.getByRole("group", { name: "Photo 1 sur 3 : a.jpg" }).parentElement
    ).toHaveAttribute("data-swapy-item", "a")
  })

  test("chaque photo est dans un emplacement de sa position", () => {
    const { container } = render(<Harness initial={initial} />)
    const slots = [...container.querySelectorAll("[data-swapy-slot]")]

    expect(slots.map((slot) => slot.getAttribute("data-swapy-slot"))).toEqual([
      "slot-0",
      "slot-1",
      "slot-2",
    ])
    expect(
      slots.map((slot) =>
        slot.firstElementChild?.getAttribute("data-swapy-item")
      )
    ).toEqual(["a", "b", "c"])
  })

  // Swapy anime les éléments de chaque vignette en les associant par rang avant / après un échange :
  // si une vignette n'a plus les mêmes éléments (la couverture a une pastille, une photo sans image une
  // icône), il lève « Cannot read properties of undefined (reading 'offsetWidth') » en plein glissement.
  test("toutes les vignettes ont la même structure, à la couverture ou non, avec image ou sans", () => {
    render(
      <Harness
        initial={[
          { id: "a", name: "a.jpg", url: "blob:keep/a" },
          { id: "b", name: "b.jpg", url: "blob:keep/b" },
          { id: "c", name: "c.jpg" },
        ]}
      />
    )

    const cover = shape(tileAt("a.jpg", 1, 3))
    expect(shape(tileAt("b.jpg", 2, 3))).toEqual(cover)
    expect(shape(tileAt("c.jpg", 3, 3))).toEqual(cover)
  })

  test("sans image, la vignette montre une icône et garde son nom accessible", () => {
    render(<Harness initial={[{ id: "z", name: "sans-apercu.jpg" }]} />)
    expect(
      screen.getByRole("group", { name: "Photo 1 sur 1 : sans-apercu.jpg" })
    ).toBeInTheDocument()
  })
})

describe("PhotoUploader : le glisser-déposer (Swapy)", () => {
  const initial: PhotoItem[] = [
    { id: "a", name: "a.jpg" },
    { id: "b", name: "b.jpg" },
    { id: "c", name: "c.jpg" },
  ]

  // Ce que Swapy fait quand on lâche une photo sur une autre : il appelle l'écouteur de `onSwap`.
  function dragTo(entries: { slot: string; item: string }[]) {
    const handler = swapy.instance.onSwap.mock.lastCall![0]
    act(() => handler({ newSlotItemMap: { asArray: entries } }))
  }

  test("Swapy est créé une fois, en échange au survol, et React garde la main sur le DOM", () => {
    render(<Harness initial={initial} />)

    expect(swapy.createSwapy).toHaveBeenCalledTimes(1)
    expect(swapy.createSwapy).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ manualSwap: true, swapMode: "hover" })
    )
  })

  test("lâcher la première photo sur la troisième les échange", () => {
    render(<Harness initial={initial} />)

    dragTo([
      { slot: "slot-0", item: "c" },
      { slot: "slot-1", item: "b" },
      { slot: "slot-2", item: "a" },
    ])

    expect(order()).toBe("c.jpg,b.jpg,a.jpg")
    // La nouvelle première est la couverture.
    expect(isCoverShown(tileAt("c.jpg", 1, 3))).toBe(true)
    expect(isCoverShown(tileAt("a.jpg", 3, 3))).toBe(false)
  })

  // Le début et la fin d'un glissement, comme Swapy les annonce (`onSwapStart`, `onSwapEnd`).
  function startDrag() {
    const handler = swapy.instance.onSwapStart.mock.lastCall![0]
    act(() => handler({}))
  }
  function endDrag() {
    const handler = swapy.instance.onSwapEnd.mock.lastCall![0]
    act(() => handler({ hasChanged: true }))
  }

  test("Swapy ne se relit pas pendant un glissement, mais à son terme : React a recréé les photos échangées", async () => {
    render(<Harness initial={initial} />)

    startDrag()
    dragTo([
      { slot: "slot-0", item: "b" },
      { slot: "slot-1", item: "a" },
      { slot: "slot-2", item: "c" },
    ])
    // Le relire ici interromprait le geste.
    expect(order()).toBe("b.jpg,a.jpg,c.jpg")
    expect(swapy.instance.update).not.toHaveBeenCalled()

    endDrag()
    // Sans cette relecture, le glissement suivant ne trouve plus rien à saisir.
    await waitFor(() => expect(swapy.instance.update).toHaveBeenCalledTimes(1))
  })

  test("un glissement sans échange ne relit pas Swapy", async () => {
    render(<Harness initial={initial} />)

    startDrag()
    endDrag()

    // Deux images d'animation : la relecture de fin de glissement, si elle existait, serait passée.
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    )
    expect(swapy.instance.update).not.toHaveBeenCalled()
  })

  test("Swapy se relit après un ajout", async () => {
    render(<Harness initial={initial} />)

    drop(photo("d.jpg"))
    await waitFor(() => expect(order()).toBe("a.jpg,b.jpg,c.jpg,d.jpg"))
    expect(swapy.instance.update).toHaveBeenCalledTimes(1)
  })

  test("un glissement suivi d'un ajout se relit une seule fois", async () => {
    render(<Harness initial={initial} />)

    startDrag()
    dragTo([
      { slot: "slot-0", item: "b" },
      { slot: "slot-1", item: "a" },
      { slot: "slot-2", item: "c" },
    ])
    endDrag()
    drop(photo("d.jpg"))
    await waitFor(() => expect(order()).toBe("b.jpg,a.jpg,c.jpg,d.jpg"))

    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    )
    expect(swapy.instance.update).toHaveBeenCalledTimes(1)
  })

  test("Swapy se relit après le retrait d'une photo", async () => {
    render(<Harness initial={initial} />)
    fireEvent.click(screen.getByRole("button", { name: "Retirer b.jpg" }))
    await waitFor(() => expect(swapy.instance.update).toHaveBeenCalledTimes(1))
  })

  test("avec une seule photo il n'y a rien à échanger : glissement désactivé, pas de rappel", () => {
    render(<Harness initial={[initial[0]]} />)

    expect(swapy.instance.enable).toHaveBeenLastCalledWith(false)
    expect(screen.queryByText(LABELS.reorderHint)).not.toBeInTheDocument()
  })

  test("avec plusieurs photos, le glissement est actif et le rappel visible", () => {
    render(<Harness initial={initial} />)

    expect(swapy.instance.enable).toHaveBeenLastCalledWith(true)
    expect(screen.getByText(LABELS.reorderHint)).toBeInTheDocument()
  })

  test("Swapy est détruit quand le composant disparaît", () => {
    const { unmount } = render(<Harness initial={initial} />)
    unmount()
    expect(swapy.instance.destroy).toHaveBeenCalled()
  })
})

describe("PhotoUploader : le clavier", () => {
  const initial: PhotoItem[] = [
    { id: "a", name: "a.jpg" },
    { id: "b", name: "b.jpg" },
    { id: "c", name: "c.jpg" },
  ]
  const tile = (name: string, position: number) =>
    screen.getByRole("group", { name: `Photo ${position} sur 3 : ${name}` })

  test("flèche droite décale la photo d'un cran, annonce sa position et lui rend le focus", () => {
    render(<Harness initial={initial} />)
    tile("a.jpg", 1).focus()

    fireEvent.keyDown(tile("a.jpg", 1), { key: "ArrowRight" })

    expect(order()).toBe("b.jpg,a.jpg,c.jpg")
    expect(screen.getByText("a.jpg en position 2 sur 3")).toHaveAttribute(
      "aria-live",
      "polite"
    )
    expect(tile("a.jpg", 2)).toHaveFocus()
  })

  test("flèche gauche la ramène ; au bout de la liste, rien ne bouge", () => {
    render(<Harness initial={initial} />)

    fireEvent.keyDown(tile("a.jpg", 1), { key: "ArrowLeft" })
    expect(order()).toBe("a.jpg,b.jpg,c.jpg")

    fireEvent.keyDown(tile("c.jpg", 3), { key: "ArrowRight" })
    expect(order()).toBe("a.jpg,b.jpg,c.jpg")

    fireEvent.keyDown(tile("c.jpg", 3), { key: "ArrowLeft" })
    expect(order()).toBe("a.jpg,c.jpg,b.jpg")
  })

  test("une flèche tapée sur la croix ne décale pas la photo", () => {
    render(<Harness initial={initial} />)
    fireEvent.keyDown(screen.getByRole("button", { name: "Retirer a.jpg" }), {
      key: "ArrowRight",
    })
    expect(order()).toBe("a.jpg,b.jpg,c.jpg")
  })
})

describe("PhotoUploader : la pagination", () => {
  const names = "abcdefgh".split("")
  const many: PhotoItem[] = names.map((name) => ({
    id: name,
    name: `${name}.jpg`,
  }))
  const pager = {
    previous: () => screen.getByRole("button", { name: LABELS.previousPage }),
    next: () => screen.getByRole("button", { name: LABELS.nextPage }),
  }
  const tilesShown = () =>
    screen
      .getAllByRole("group", { name: /^Photo \d+ sur \d+ : / })
      .map((tile) => tile.getAttribute("aria-label")!.split(" : ")[1])

  test("dès la première photo, les boutons sont là mais grisés : tout tient sur une page", () => {
    render(<Harness initial={many.slice(0, 1)} />)
    expect(pager.previous()).toBeDisabled()
    expect(pager.next()).toBeDisabled()
  })

  test("jusqu'à six photos, une seule page : les deux boutons restent grisés", () => {
    render(<Harness initial={many.slice(0, 6)} />)

    expect(tilesShown()).toHaveLength(6)
    expect(pager.previous()).toBeDisabled()
    expect(pager.next()).toBeDisabled()
  })

  test("l'en-tête n'affiche que le décompte, le rappel et les deux boutons : aucun texte de code égaré", () => {
    const { container } = render(<Harness initial={many.slice(0, 7)} />)

    // Un commentaire mal placé dans le JSX s'afficherait à l'écran comme du texte.
    expect(container.textContent).not.toContain("//")
    expect(container.textContent).not.toContain("{/*")
    const header = screen.getByText("7 photos").closest("div")!
    // Le titre (lu par les lecteurs d'écran seulement), le décompte, le rappel : les boutons sont
    // des icônes, sans texte.
    expect(header.textContent).toBe(
      `${LABELS.title}7 photos${LABELS.reorderHint}`
    )
  })

  test("sans photo, pas de galerie donc pas de boutons", () => {
    render(<Harness />)
    expect(
      screen.queryByRole("button", { name: LABELS.nextPage })
    ).not.toBeInTheDocument()
  })

  test("au-delà de six, la galerie montre six photos et les boutons apparaissent", () => {
    render(<Harness initial={many} />)

    expect(tilesShown()).toEqual(names.slice(0, 6).map((n) => `${n}.jpg`))
    expect(pager.previous()).toBeDisabled()
    expect(pager.next()).toBeEnabled()
  })

  test("suivant montre le reste, avec les rangs de toute la liste ; précédent revient", () => {
    render(<Harness initial={many} />)

    fireEvent.click(pager.next())

    expect(tilesShown()).toEqual(["g.jpg", "h.jpg"])
    expect(
      screen.getByRole("group", { name: "Photo 7 sur 8 : g.jpg" })
    ).toBeInTheDocument()
    expect(pager.next()).toBeDisabled()
    expect(pager.previous()).toBeEnabled()

    fireEvent.click(pager.previous())
    expect(tilesShown()).toHaveLength(6)
    expect(pager.previous()).toBeDisabled()
  })

  test("le décompte est à gauche de l'en-tête, les boutons à droite, et le titre ne se voit plus", () => {
    render(<Harness initial={many} />)

    const count = screen.getByText("8 photos")
    const hint = screen.getByText(LABELS.reorderHint)
    const title = screen.getByText(LABELS.title)
    const buttons = pager.previous().parentElement!

    expect(title).toHaveClass("sr-only")
    expect(count.parentElement).toContainElement(hint)
    // Dans l'ordre du DOM : le texte d'abord, les boutons ensuite.
    expect(
      count.compareDocumentPosition(buttons) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    // Le groupe garde son nom (le titre, lu seulement par les lecteurs d'écran).
    expect(
      screen.getByRole("group", { name: LABELS.title })
    ).toBeInTheDocument()
  })

  test("la couverture n'est que sur la première page", () => {
    render(<Harness initial={many} />)
    fireEvent.click(pager.next())

    expect(isCoverShown(tileAt("g.jpg", 7, 8))).toBe(false)
    expect(isCoverShown(tileAt("h.jpg", 8, 8))).toBe(false)
  })

  test("des photos déposées sur une page pleine amènent sur la page des nouvelles", async () => {
    render(<Harness initial={many.slice(0, 6)} />)

    drop(photo("g.jpg"), photo("h.jpg"))

    await waitFor(() => expect(order()).toContain("h.jpg"))
    expect(tilesShown()).toEqual(["g.jpg", "h.jpg"])
  })

  test("retirer la dernière photo de la dernière page ramène à la page d'avant", async () => {
    render(<Harness initial={many.slice(0, 7)} />)
    fireEvent.click(pager.next())
    expect(tilesShown()).toEqual(["g.jpg"])

    fireEvent.click(screen.getByRole("button", { name: "Retirer g.jpg" }))

    await waitFor(() => expect(tilesShown()).toHaveLength(6))
    // Une seule page : les boutons restent là, grisés.
    expect(pager.next()).toBeDisabled()
    expect(pager.previous()).toBeDisabled()
  })

  test("Swapy se relit quand on change de page", () => {
    render(<Harness initial={many} />)

    fireEvent.click(pager.next())

    expect(swapy.instance.update).toHaveBeenCalledTimes(1)
  })

  test("un glissement sur la deuxième page ne change que cette page", () => {
    render(<Harness initial={many} />)
    fireEvent.click(pager.next())

    act(() =>
      swapy.instance.onSwap.mock.lastCall![0]({
        newSlotItemMap: {
          asArray: [
            { slot: "slot-0", item: "h" },
            { slot: "slot-1", item: "g" },
          ],
        },
      })
    )

    expect(order()).toBe("a.jpg,b.jpg,c.jpg,d.jpg,e.jpg,f.jpg,h.jpg,g.jpg")
  })

  test("avec une seule photo sur la page, le glissement est désactivé", () => {
    render(<Harness initial={many.slice(0, 7)} />)
    fireEvent.click(pager.next())

    expect(swapy.instance.enable).toHaveBeenLastCalledWith(false)
    // Le rappel du glisser reste : on réordonne encore au clavier, d'une page à l'autre.
    expect(screen.getByText(LABELS.reorderHint)).toBeInTheDocument()
  })

  test("décaler au clavier la dernière photo de la page la fait passer sur la suivante, et la galerie la suit", () => {
    render(<Harness initial={many} />)
    tileAt("f.jpg", 6, 8).focus()

    fireEvent.keyDown(tileAt("f.jpg", 6, 8), { key: "ArrowRight" })

    expect(order()).toBe("a.jpg,b.jpg,c.jpg,d.jpg,e.jpg,g.jpg,f.jpg,h.jpg")
    expect(tilesShown()).toEqual(["f.jpg", "h.jpg"])
    expect(tileAt("f.jpg", 7, 8)).toHaveFocus()
    expect(screen.getByText("f.jpg en position 7 sur 8")).toBeInTheDocument()
  })

  test("et à l'envers : la première photo de la deuxième page remonte sur la première", () => {
    render(<Harness initial={many} />)
    fireEvent.click(pager.next())
    tileAt("g.jpg", 7, 8).focus()

    fireEvent.keyDown(tileAt("g.jpg", 7, 8), { key: "ArrowLeft" })

    expect(tilesShown()).toEqual([
      "a.jpg",
      "b.jpg",
      "c.jpg",
      "d.jpg",
      "e.jpg",
      "g.jpg",
    ])
    expect(tileAt("g.jpg", 6, 8)).toHaveFocus()
  })

  test("`pageSize` règle la taille de la page", () => {
    function Small() {
      const [value, setValue] = useState<PhotoItem[]>(many)
      return (
        <PhotoUploader
          {...RULES}
          pageSize={3}
          value={value}
          onChange={setValue}
          labels={LABELS}
        />
      )
    }
    render(<Small />)

    expect(tilesShown()).toEqual(["a.jpg", "b.jpg", "c.jpg"])
    fireEvent.click(pager.next())
    fireEvent.click(pager.next())
    expect(tilesShown()).toEqual(["g.jpg", "h.jpg"])
  })
})

describe("PhotoUploader : le retrait animé", () => {
  const initial: PhotoItem[] = [
    { id: "a", name: "a.jpg" },
    { id: "b", name: "b.jpg" },
  ]

  test("la croix ne retire qu'une fois, même cliquée deux fois", async () => {
    const onChange = vi.fn()
    render(<Harness initial={initial} onChange={onChange} />)
    const cross = screen.getByRole("button", { name: "Retirer a.jpg" })

    fireEvent.click(cross)
    fireEvent.click(cross)

    await waitFor(() => expect(order()).toBe("b.jpg"))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  test("pendant qu'elle rétrécit, la croix est désactivée", async () => {
    render(<Harness initial={initial} />)
    const cross = screen.getByRole("button", { name: "Retirer b.jpg" })

    fireEvent.click(cross)

    expect(cross).toBeDisabled()
    await waitFor(() => expect(order()).toBe("a.jpg"))
  })

  test("deux retraits successifs retirent bien les deux photos", async () => {
    render(
      <Harness
        initial={[
          ...initial,
          { id: "c", name: "c.jpg" },
          { id: "d", name: "d.jpg" },
        ]}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Retirer b.jpg" }))
    fireEvent.click(screen.getByRole("button", { name: "Retirer c.jpg" }))

    await waitFor(() => expect(order()).toBe("a.jpg,d.jpg"))
  })
})

describe("PhotoUploader : le message d'erreur", () => {
  const MESSAGE = "Ajoutez au moins une photo."

  function WithError({ error }: { error?: string }) {
    const [value, setValue] = useState<PhotoItem[]>([])
    return (
      <PhotoUploader
        {...RULES}
        value={value}
        onChange={setValue}
        labels={LABELS}
        error={error}
      />
    )
  }

  test("sans erreur, rien n'est affiché sous la zone et la zone n'est pas en erreur", () => {
    render(<WithError />)

    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    expect(zone()).not.toHaveAttribute("data-invalid")
    expect(zone()).not.toHaveAttribute("aria-describedby")
  })

  test("l'erreur s'affiche dans un composant « Empty » : un médaillon avec une icône, puis le message", () => {
    const { container } = render(<WithError error={MESSAGE} />)

    const alert = screen.getByRole("alert")
    expect(alert).toHaveAttribute("data-slot", "empty")
    expect(alert).toHaveTextContent(MESSAGE)
    // L'icône est dans le médaillon du composant, décorative.
    const media = container.querySelector("[data-slot=empty-icon]")!
    expect(media).toBeInTheDocument()
    expect(media.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
    expect(
      container.querySelector("[data-slot=empty-title]")
    ).toHaveTextContent(MESSAGE)
  })

  test("la zone passe en erreur et le message lui est relié (lecteurs d'écran)", () => {
    render(<WithError error={MESSAGE} />)

    expect(zone()).toHaveAttribute("data-invalid", "true")
    expect(zone()).toHaveAttribute(
      "aria-describedby",
      screen.getByRole("alert").id
    )
  })

  test("le message est sous la zone, avant les refus de fichiers", async () => {
    render(<WithError error={MESSAGE} />)
    drop(photo("animation.gif", "image/gif"))
    await screen.findByText("animation.gif : format refusé")

    const empty = screen.getByText(MESSAGE).closest("[data-slot=empty]")!
    const rejections = screen.getByText("animation.gif : format refusé")
    expect(
      zone().compareDocumentPosition(empty) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(
      empty.compareDocumentPosition(rejections) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  test("l'erreur disparaît quand le parent la retire", async () => {
    const { rerender } = render(<WithError error={MESSAGE} />)
    expect(screen.getByText(MESSAGE)).toBeInTheDocument()

    rerender(<WithError />)

    await waitFor(() =>
      expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument()
    )
  })
})

// Un `matchMedia` que le test pilote : la fenêtre passe le seuil `sm`, ou le quitte.
function stubViewport(isSm: boolean) {
  const listeners = new Set<() => void>()
  let matches = isSm
  vi.stubGlobal("matchMedia", (query: string) => ({
    // Seule la requête de largeur dépend de la fenêtre (`pointer: coarse`, lu par Swapy, reste faux).
    get matches() {
      return query.includes("min-width") && matches
    },
    addEventListener: (_: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) =>
      listeners.delete(listener),
  }))
  return {
    resize(next: boolean) {
      matches = next
      act(() => listeners.forEach((listener) => listener()))
    },
  }
}

describe("PhotoUploader : la taille de page suit l'écran", () => {
  const ten: PhotoItem[] = "abcdefghij".split("").map((name) => ({
    id: name,
    name: `${name}.jpg`,
  }))
  const shown = () =>
    screen.getAllByRole("group", { name: /^Photo \d+ sur \d+ : / }).length
  const next = () => screen.getByRole("button", { name: LABELS.nextPage })

  afterEach(() => vi.unstubAllGlobals())

  function Responsive({ initial = ten }: { initial?: PhotoItem[] }) {
    const [value, setValue] = useState<PhotoItem[]>(initial)
    // Sans `pageSize` : la valeur par défaut du composant (4, puis 6 à partir de `sm`).
    return (
      <PhotoUploader
        {...RULES}
        value={value}
        onChange={setValue}
        labels={LABELS}
      />
    )
  }

  test("sous `sm`, la page montre quatre photos (deux colonnes, deux rangées)", () => {
    stubViewport(false)
    render(<Responsive />)

    expect(shown()).toBe(4)
    fireEvent.click(next())
    expect(shown()).toBe(4)
    fireEvent.click(next())
    expect(shown()).toBe(2)
  })

  test("à partir de `sm`, la page montre six photos (trois colonnes, deux rangées)", () => {
    stubViewport(true)
    render(<Responsive />)

    expect(shown()).toBe(6)
    fireEvent.click(next())
    expect(shown()).toBe(4)
  })

  test("la page suit la fenêtre quand elle passe le seuil, sans recharger", () => {
    const viewport = stubViewport(false)
    render(<Responsive />)
    expect(shown()).toBe(4)

    viewport.resize(true)
    expect(shown()).toBe(6)

    viewport.resize(false)
    expect(shown()).toBe(4)
  })

  test("six photos tiennent sur une page à partir de `sm`, pas en dessous : « suivant » se dégrise", () => {
    const viewport = stubViewport(true)
    render(<Responsive initial={ten.slice(0, 6)} />)
    expect(next()).toBeDisabled()

    viewport.resize(false)

    expect(shown()).toBe(4)
    expect(next()).toBeEnabled()
  })

  test("en changeant de taille, la page garde visible la photo qu'on regardait", () => {
    const viewport = stubViewport(true)
    render(<Responsive />)
    fireEvent.click(next())
    // Page 2 à six par page : les photos 7 à 10.
    expect(
      screen.getByRole("group", { name: /^Photo 7 sur 10 : g.jpg/ })
    ).toBeInTheDocument()

    viewport.resize(false)

    // Quatre par page : la photo 7 est sur la page 2 (photos 5 à 8).
    expect(
      screen.getByRole("group", { name: /^Photo 7 sur 10 : g.jpg/ })
    ).toBeInTheDocument()
    expect(shown()).toBe(4)
  })

  test("un nombre fixe ignore la taille de l'écran", () => {
    stubViewport(false)
    render(<Harness initial={ten} pageSize={5} />)
    expect(shown()).toBe(5)
  })

  test("une taille par écran se règle : `{ base, sm }`", () => {
    const viewport = stubViewport(false)
    render(<Harness initial={ten} pageSize={{ base: 2, sm: 8 }} />)
    expect(shown()).toBe(2)

    viewport.resize(true)
    expect(shown()).toBe(8)
  })
})
