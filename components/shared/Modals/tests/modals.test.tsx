import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { KeyRoundIcon, Trash2Icon, UserPlusIcon } from "lucide-react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useModalController } from "@/hooks/use-modal-controller"
import { useModalLock } from "@/hooks/use-modal-lock"

import { AvatarModalHeader } from "../avatar-modal-header"
import { ConfirmModalContent } from "../confirm-modal-content"
import { CustomFormModalContent } from "../custom-form-modal-content"
import { FormModalContent } from "../form-modal-content"
import { IconModalHeader } from "../icon-modal-header"
import type { ModalOptions } from "../modal-context"
import { ModalProvider } from "../modal-provider"

// Le routeur n'existe pas sous vitest : le pathname se règle ici.
const navigation = vi.hoisted(() => ({ pathname: "/clients" }))
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }))

// Les fenêtres de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

// Un bouton par fenêtre à ouvrir, comme une page qui appelle `open()`.
function Opener({ windows }: { windows: Record<string, ModalOptions> }) {
  const { open, close } = useModalController()
  return (
    <>
      {Object.entries(windows).map(([name, options]) => (
        <button key={name} type="button" onClick={() => open(options)}>
          {name}
        </button>
      ))}
      <button type="button" onClick={close}>
        fermer-depuis-la-page
      </button>
    </>
  )
}

function renderWindows(windows: Record<string, ModalOptions>) {
  // Un élément neuf à chaque rendu : React saute le rendu d'un élément identique, et le
  // pathname simulé ne serait pas relu (Next, lui, relance le rendu par son contexte).
  const ui = () => (
    <ModalProvider>
      <Opener windows={windows} />
    </ModalProvider>
  )
  const view = render(ui())
  return { ...view, rerenderWindows: () => view.rerender(ui()) }
}

// L'icône du titre d'une fenêtre ouverte, ou `null`.
const titleIcon = (dialog: HTMLElement) =>
  dialog.querySelector<SVGElement>('[data-slot="modal-icon"]')

const closed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())

function Locked() {
  useModalLock(true)
  return <p>Envoi en cours</p>
}

beforeEach(() => {
  navigation.pathname = "/clients"
})

describe("useModalController", () => {
  test("hors d'un ModalProvider, il le dit au lieu de ne rien faire", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<Opener windows={{}} />)).toThrow(/ModalProvider/)
    spy.mockRestore()
  })
})

describe("ModalProvider", () => {
  test("open() affiche le contenu dans une fenêtre, close() la ferme", async () => {
    renderWindows({ A: { components: <p>Contenu A</p> } })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    click(screen.getByRole("button", { name: "A" }))
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByText("Contenu A")).toBeInTheDocument()

    click(
      screen.getByRole("button", {
        name: "fermer-depuis-la-page",
        hidden: true,
      })
    )
    await closed()
    expect(screen.queryByText("Contenu A")).not.toBeInTheDocument()
  })

  test("rouvrir juste après une fermeture affiche la nouvelle fenêtre et la garde", async () => {
    renderWindows({
      A: { components: <p>Contenu A</p> },
      B: { components: <p>Contenu B</p> },
    })
    click(screen.getByRole("button", { name: "A" }))
    await screen.findByText("Contenu A")

    // Fermer puis rouvrir dans la foulée : aucun nettoyage différé de A (l'ancien minuteur de
    // 1 s du hook) ne doit effacer le contenu de B. D'où l'attente de plus d'une seconde.
    click(
      screen.getByRole("button", {
        name: "fermer-depuis-la-page",
        hidden: true,
      })
    )
    click(screen.getByRole("button", { name: "B", hidden: true }))

    expect(await screen.findByText("Contenu B")).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 1200))
    expect(screen.getByText("Contenu B")).toBeInTheDocument()
    expect(screen.queryByText("Contenu A")).not.toBeInTheDocument()
  })

  test("Échap ferme la fenêtre", async () => {
    renderWindows({ A: { components: <p>Contenu A</p> } })
    click(screen.getByRole("button", { name: "A" }))
    const dialog = await screen.findByRole("dialog")

    fireEvent.keyDown(dialog, { key: "Escape" })

    await closed()
  })

  test("`role: alertdialog` donne le rôle d'une alerte ; sans lui, c'est un dialog", async () => {
    renderWindows({
      Alerte: { components: <p>Sûr ?</p>, role: "alertdialog" },
      Normale: { components: <p>Info</p> },
    })

    click(screen.getByRole("button", { name: "Alerte" }))
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" })
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )

    click(screen.getByRole("button", { name: "Normale" }))
    expect(await screen.findByRole("dialog")).toBeInTheDocument()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })

  test("`size` règle la largeur ; `contentClassName` s'y ajoute", async () => {
    renderWindows({
      Large: {
        components: <p>Large</p>,
        size: "lg",
        contentClassName: "ma-classe",
      },
    })
    click(screen.getByRole("button", { name: "Large" }))
    const dialog = await screen.findByRole("dialog")

    expect(dialog).toHaveClass("sm:max-w-lg", "ma-classe", "theme-lux")
    expect(dialog).not.toHaveClass("sm:max-w-sm")
  })

  test("un contenu qui verrouille empêche Échap de fermer la fenêtre", async () => {
    renderWindows({ Verrou: { components: <Locked /> } })
    click(screen.getByRole("button", { name: "Verrou" }))
    const dialog = await screen.findByRole("dialog")

    fireEvent.keyDown(dialog, { key: "Escape" })
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("Envoi en cours")).toBeInTheDocument()
  })

  test("un changement de page ferme la fenêtre", async () => {
    const { rerenderWindows } = renderWindows({
      A: { components: <p>Contenu A</p> },
    })
    click(screen.getByRole("button", { name: "A" }))
    await screen.findByText("Contenu A")

    navigation.pathname = "/employes"
    rerenderWindows()

    await closed()
  })
})

describe("FormModalContent", () => {
  test("titre, description, formulaire et croix qui ferme", async () => {
    renderWindows({
      Formulaire: {
        components: (
          <FormModalContent title="Ajouter un client" description="Identité.">
            <input aria-label="Nom" />
          </FormModalContent>
        ),
      },
    })
    click(screen.getByRole("button", { name: "Formulaire" }))
    const dialog = await screen.findByRole("dialog", {
      name: "Ajouter un client",
    })

    expect(within(dialog).getByText("Identité.")).toBeInTheDocument()
    expect(within(dialog).getByLabelText("Nom")).toBeInTheDocument()

    click(within(dialog).getByRole("button", { name: "Fermer" }))
    await closed()
  })

  test("une icône se place à gauche du titre, sans changer son nom accessible", async () => {
    renderWindows({
      Formulaire: {
        components: (
          <FormModalContent title="Ajouter un client" icon={UserPlusIcon}>
            <input aria-label="Nom" />
          </FormModalContent>
        ),
      },
    })
    click(screen.getByRole("button", { name: "Formulaire" }))
    const dialog = await screen.findByRole("dialog", {
      name: "Ajouter un client",
    })

    const heading = within(dialog).getByRole("heading", {
      name: "Ajouter un client",
    })
    const icon = titleIcon(dialog)
    expect(icon).not.toBeNull()
    // Dans le titre, avant le texte : à sa gauche, sur sa ligne.
    expect(heading.firstElementChild).toBe(icon)
    expect(icon).toHaveAttribute("aria-hidden", "true")
    expect(icon).toHaveClass("text-lux-gold")
  })

  test("sans icône, le titre n'en porte pas", async () => {
    renderWindows({
      Formulaire: {
        components: (
          <FormModalContent title="Ajouter un client">
            <input aria-label="Nom" />
          </FormModalContent>
        ),
      },
    })
    click(screen.getByRole("button", { name: "Formulaire" }))
    const dialog = await screen.findByRole("dialog")

    expect(titleIcon(dialog)).toBeNull()
  })
})

describe("CustomFormModalContent", () => {
  test("l'en-tête libre nomme la fenêtre ; croix et formulaire comme FormModalContent", async () => {
    renderWindows({
      Perso: {
        components: (
          <CustomFormModalContent
            header={
              <div>
                <DialogTitle>Mon en-tête</DialogTitle>
                <DialogDescription>Sur mesure.</DialogDescription>
              </div>
            }
          >
            <input aria-label="Nom" />
          </CustomFormModalContent>
        ),
      },
    })
    click(screen.getByRole("button", { name: "Perso" }))
    const dialog = await screen.findByRole("dialog", { name: "Mon en-tête" })

    expect(within(dialog).getByText("Sur mesure.")).toBeInTheDocument()
    expect(within(dialog).getByLabelText("Nom")).toBeInTheDocument()

    click(within(dialog).getByRole("button", { name: "Fermer" }))
    await closed()
  })

  test("AvatarModalHeader : l'avatar à gauche du titre, les initiales du nom complet à défaut de photo", async () => {
    renderWindows({
      Avatar: {
        components: (
          <CustomFormModalContent
            header={
              <AvatarModalHeader
                fullName="Malick Drake"
                title="Modifier le client"
                description="Visible par toute l'agence."
              />
            }
          >
            <input aria-label="Nom" />
          </CustomFormModalContent>
        ),
      },
    })
    click(screen.getByRole("button", { name: "Avatar" }))
    const dialog = await screen.findByRole("dialog", {
      name: "Modifier le client",
    })

    const avatar = within(dialog).getByRole("img", { name: "Malick Drake" })
    expect(within(avatar).getByText("MD")).toBeInTheDocument()
    expect(
      within(dialog).getByText("Visible par toute l'agence.")
    ).toBeInTheDocument()
    // L'avatar précède le titre dans la page : il est à sa gauche.
    const heading = within(dialog).getByRole("heading", {
      name: "Modifier le client",
    })
    expect(
      avatar.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  test("AvatarModalHeader : une photo qui n'est pas chargée laisse les initiales ; un seul mot en donne deux", async () => {
    renderWindows({
      Photo: {
        components: (
          <CustomFormModalContent
            header={
              <AvatarModalHeader
                fullName="Madonna"
                src="https://exemple.test/photo.jpg"
                title="Profil"
              />
            }
          >
            <p>…</p>
          </CustomFormModalContent>
        ),
      },
    })
    click(screen.getByRole("button", { name: "Photo" }))
    const dialog = await screen.findByRole("dialog", { name: "Profil" })

    // jsdom ne charge pas les images : le repli reste affiché, comme pendant un vrai chargement.
    expect(
      within(within(dialog).getByRole("img", { name: "Madonna" })).getByText(
        "MA"
      )
    ).toBeInTheDocument()
  })

  test("AvatarModalHeader : `initials` remplace celles du nom complet", async () => {
    renderWindows({
      Initiales: {
        components: (
          <CustomFormModalContent
            header={
              <AvatarModalHeader
                fullName="Joseph Merlin Gates"
                initials="JG"
                title="Fiche"
              />
            }
          >
            <p>…</p>
          </CustomFormModalContent>
        ),
      },
    })
    click(screen.getByRole("button", { name: "Initiales" }))
    const dialog = await screen.findByRole("dialog", { name: "Fiche" })

    const avatar = within(dialog).getByRole("img", {
      name: "Joseph Merlin Gates",
    })
    expect(within(avatar).getByText("JG")).toBeInTheDocument()
    expect(within(avatar).queryByText("JM")).not.toBeInTheDocument()
  })

  test("IconModalHeader : le médaillon à gauche du titre, rouge en ton destructif", async () => {
    renderWindows({
      Defaut: {
        components: (
          <CustomFormModalContent
            header={
              <IconModalHeader
                icon={KeyRoundIcon}
                title="Mot de passe"
                description="Temporaire."
              />
            }
          >
            <p>…</p>
          </CustomFormModalContent>
        ),
      },
      Alerte: {
        components: (
          <CustomFormModalContent
            header={
              <IconModalHeader
                icon={Trash2Icon}
                tone="destructive"
                title="Danger"
              />
            }
          >
            <p>…</p>
          </CustomFormModalContent>
        ),
      },
    })

    click(screen.getByRole("button", { name: "Defaut" }))
    const dialog = await screen.findByRole("dialog", { name: "Mot de passe" })
    const badge = dialog.querySelector('[data-slot="modal-icon-badge"]')
    expect(badge).not.toBeNull()
    expect(badge).toHaveClass("text-lux-gold")
    expect(badge).toHaveAttribute("aria-hidden", "true")
    expect(within(dialog).getByText("Temporaire.")).toBeInTheDocument()
    expect(
      badge!.compareDocumentPosition(
        within(dialog).getByRole("heading", { name: "Mot de passe" })
      ) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()

    click(within(dialog).getByRole("button", { name: "Fermer" }))
    await closed()

    click(screen.getByRole("button", { name: "Alerte" }))
    const alert = await screen.findByRole("dialog", { name: "Danger" })
    expect(alert.querySelector('[data-slot="modal-icon-badge"]')).toHaveClass(
      "text-lux-alert-soft"
    )
  })
})

describe("ConfirmModalContent", () => {
  function confirmWindow(
    props: Partial<Parameters<typeof ConfirmModalContent>[0]>
  ) {
    return renderWindows({
      Confirmer: {
        role: "alertdialog",
        components: (
          <ConfirmModalContent
            title="Supprimer ?"
            description="Définitif."
            confirmLabel="Supprimer"
            pendingLabel="Suppression…"
            {...props}
          />
        ),
      },
    })
  }

  test("confirmer exécute l'action puis ferme la fenêtre", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    confirmWindow({ onConfirm, tone: "destructive" })
    click(screen.getByRole("button", { name: "Confirmer" }))
    const dialog = await screen.findByRole("alertdialog", {
      name: "Supprimer ?",
    })
    expect(within(dialog).getByText("Définitif.")).toBeInTheDocument()

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
  })

  test("pendant l'envoi : libellé d'attente, boutons bloqués, Échap sans effet", async () => {
    let finish!: () => void
    const onConfirm = vi.fn(
      () => new Promise<void>((resolve) => (finish = resolve))
    )
    confirmWindow({ onConfirm })
    click(screen.getByRole("button", { name: "Confirmer" }))
    const dialog = await screen.findByRole("alertdialog")

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    expect(
      await within(dialog).findByRole("button", { name: "Suppression…" })
    ).toBeDisabled()
    expect(
      within(dialog).getByRole("button", { name: "Annuler" })
    ).toBeDisabled()
    fireEvent.keyDown(dialog, { key: "Escape" })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()

    finish()
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
  })

  test("un échec laisse la fenêtre ouverte et le bouton de nouveau actif", async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error("refusé"))
    confirmWindow({ onConfirm })
    click(screen.getByRole("button", { name: "Confirmer" }))
    const dialog = await screen.findByRole("alertdialog")

    click(within(dialog).getByRole("button", { name: "Supprimer" }))

    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1))
    expect(
      await within(dialog).findByRole("button", { name: "Supprimer" })
    ).toBeEnabled()
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
  })

  test("annuler ferme sans exécuter l'action", async () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn().mockResolvedValue(undefined)
    confirmWindow({ onConfirm, onCancel })
    click(screen.getByRole("button", { name: "Confirmer" }))
    const dialog = await screen.findByRole("alertdialog")

    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1))
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )
    expect(onConfirm).not.toHaveBeenCalled()
  })

  test("destructive : un triangle d'alerte rouge à gauche du titre, par défaut", async () => {
    confirmWindow({ tone: "destructive", onConfirm: vi.fn() })
    click(screen.getByRole("button", { name: "Confirmer" }))
    const dialog = await screen.findByRole("alertdialog", {
      name: "Supprimer ?",
    })

    const icon = titleIcon(dialog)
    expect(icon).not.toBeNull()
    expect(icon).toHaveClass("text-lux-alert-soft")
    expect(
      within(dialog).getByRole("heading", { name: "Supprimer ?" })
        .firstElementChild
    ).toBe(icon)
  })

  test("`icon` remplace l'icône par défaut ; sans ton destructif, il n'y en a pas", async () => {
    const { unmount } = confirmWindow({
      tone: "destructive",
      icon: Trash2Icon,
      onConfirm: vi.fn(),
    })
    click(screen.getByRole("button", { name: "Confirmer" }))
    const dialog = await screen.findByRole("alertdialog")
    expect(titleIcon(dialog)?.getAttribute("class")).toContain("trash")
    unmount()

    confirmWindow({ onConfirm: vi.fn() })
    click(screen.getByRole("button", { name: "Confirmer" }))
    expect(titleIcon(await screen.findByRole("alertdialog"))).toBeNull()
  })

  test("`isConfirmDisabled` bloque la confirmation", async () => {
    confirmWindow({ isConfirmDisabled: true, onConfirm: vi.fn() })
    click(screen.getByRole("button", { name: "Confirmer" }))
    const dialog = await screen.findByRole("alertdialog")

    expect(
      within(dialog).getByRole("button", { name: "Supprimer" })
    ).toBeDisabled()
  })

  test("le contenu en plus (children) s'affiche entre la description et les boutons", async () => {
    confirmWindow({
      children: (
        <ul>
          <li>Malick Drake</li>
        </ul>
      ),
    })
    click(screen.getByRole("button", { name: "Confirmer" }))
    const dialog = await screen.findByRole("alertdialog")

    expect(within(dialog).getByText("Malick Drake")).toBeInTheDocument()
  })
})
