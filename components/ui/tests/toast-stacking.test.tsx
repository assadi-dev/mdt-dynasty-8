import { render } from "@testing-library/react"
import { expect, test } from "vitest"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "../alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../dialog"
import { Toaster } from "../toast"

// La couche d'un élément, lue dans sa classe `z-<n>` (jsdom ne calcule pas le CSS).
function zIndexOf(element: Element | null) {
  const match = /(?:^|\s)z-(\d+)(?:\s|$)/.exec(element?.className ?? "")
  return match ? Number(match[1]) : Number.NaN
}

const viewport = () =>
  document.querySelector('[data-slot="toast-viewport"]') as HTMLElement

// Le bug : un toast d'erreur posé au même niveau que le fond d'une fenêtre (`z-50`) passait dessous, et le
// fond le floutait (`backdrop-blur-xs`) et l'assombrissait. Le portail de la fenêtre est ajouté après, à
// l'ouverture : à niveau égal, c'est elle qui gagne.
test("les toasts passent au-dessus du fond et du contenu d'une fenêtre ouverte", () => {
  render(
    <>
      <Toaster />
      <Dialog open>
        <DialogContent>
          <DialogTitle>Titre</DialogTitle>
          <DialogDescription>Description</DialogDescription>
        </DialogContent>
      </Dialog>
    </>
  )

  const overlay = document.querySelector('[data-slot="dialog-overlay"]')
  const content = document.querySelector('[data-slot="dialog-content"]')
  expect(overlay).not.toBeNull()
  expect(zIndexOf(viewport())).toBeGreaterThan(zIndexOf(overlay))
  expect(zIndexOf(viewport())).toBeGreaterThan(zIndexOf(content))
})

test("même chose au-dessus d'une alerte (suppression : fenêtre `alertdialog`)", () => {
  render(
    <>
      <Toaster />
      <AlertDialog open>
        <AlertDialogContent>
          <AlertDialogTitle>Supprimer ?</AlertDialogTitle>
          <AlertDialogDescription>Description</AlertDialogDescription>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )

  const overlay = document.querySelector('[data-slot="alert-dialog-overlay"]')
  const content = document.querySelector('[data-slot="alert-dialog-content"]')
  expect(overlay).not.toBeNull()
  expect(content).not.toBeNull()
  expect(zIndexOf(viewport())).toBeGreaterThan(zIndexOf(overlay))
  expect(zIndexOf(viewport())).toBeGreaterThan(zIndexOf(content))
})

test("le conteneur des toasts reste fixe et laisse passer les clics sur la page", () => {
  render(<Toaster />)
  expect(viewport()).toHaveClass("fixed", "pointer-events-none")
})
