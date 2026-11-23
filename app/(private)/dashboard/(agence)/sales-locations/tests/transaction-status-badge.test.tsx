import { render } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { TRANSACTION } from "@/constants/transaction"
import {
  TRANSACTION_STATUSES,
  type TransactionStatus,
} from "@/features/transactions/dto/schema"

import { StatusBadge } from "../components/table/transaction-cells"

function dotOf(status: TransactionStatus) {
  const { container } = render(<StatusBadge status={status} />)
  return container.querySelector<HTMLElement>("[aria-hidden='true']")!
}

describe("StatusBadge (statut d'une location ou vente)", () => {
  test("écrit toujours le mot du statut, le point seul ne dit rien", () => {
    for (const status of TRANSACTION_STATUSES) {
      const { container, unmount } = render(<StatusBadge status={status} />)
      expect(container).toHaveTextContent(TRANSACTION.status[status])
      unmount()
    }
  })

  test("« En cours » : point or, et en dynasty le point prend la couleur du texte (vert, jamais jaune)", () => {
    const dot = dotOf("ongoing")
    expect(dot).toHaveClass("bg-primary", "dynasty:bg-current")
  })

  test("le point reçoit la couleur du texte : il n'a pas de couleur de texte à lui", () => {
    const { container } = render(<StatusBadge status="ongoing" />)
    const badge = container.firstElementChild as HTMLElement
    const dot = badge.querySelector<HTMLElement>("[aria-hidden='true']")!
    expect(badge).toHaveClass("text-gold")
    expect(dot.className).not.toMatch(/\btext-/)
  })

  test("les autres statuts ont un point de la couleur de leur mot", () => {
    const pairs: [TransactionStatus, string, string][] = [
      ["terminated", "bg-tone-red", "text-tone-red"],
      ["investigation", "bg-tone-blue", "text-tone-blue"],
      ["missing", "bg-tone-orange", "text-tone-orange"],
      ["deceased", "bg-muted-foreground", "text-muted-foreground"],
    ]
    for (const [status, dotClass, textClass] of pairs) {
      const { container, unmount } = render(<StatusBadge status={status} />)
      const badge = container.firstElementChild as HTMLElement
      const dot = badge.querySelector("[aria-hidden='true']")!
      expect(dot).toHaveClass(dotClass)
      expect(badge).toHaveClass(textClass)
      unmount()
    }
  })
})
