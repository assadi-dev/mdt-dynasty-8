import { render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { stubImageLoading } from "@/components/shared/Avatars/tests/fake-image"
import type { Account } from "@/features/accounts/dto/schema"

import { AccountIdentityCell } from "../components/table/account-cells"

const PHOTO = "/api/v1/media?key=photos%2Femployees%2F1760875200000.jpg"

const account = (overrides: Partial<Account> = {}): Account => ({
  id: "u1",
  employeeId: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  photoUrl: null,
  email: "dominic.weston@dynasty8.us",
  role: { id: "r4", name: "Agent", level: 4, kind: "custom" },
  suspended: false,
  lastSignInAt: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  ...overrides,
})

const photo = () => document.querySelector("img")

beforeEach(() => stubImageLoading("load"))
afterEach(() => vi.unstubAllGlobals())

describe("AccountIdentityCell — avatar", () => {
  test("sans photo : les initiales de la fiche", () => {
    render(<AccountIdentityCell account={account()} isSelf={false} />)

    expect(screen.getByText("DW")).toBeInTheDocument()
    expect(photo()).not.toBeInTheDocument()
  })

  test("avec une photo (`photoUrl`) : la photo dans son cadre or, à la place des initiales", async () => {
    render(
      <AccountIdentityCell
        account={account({ photoUrl: PHOTO })}
        isSelf={false}
      />
    )

    await waitFor(() => expect(photo()).toHaveAttribute("src", PHOTO))
    expect(screen.queryByText("DW")).not.toBeInTheDocument()
    expect(document.querySelector('[data-slot="avatar"]')).toHaveClass(
      "border",
      "border-lux-gold/50"
    )
  })

  test("une photo qui ne charge pas : les initiales reviennent", async () => {
    stubImageLoading("error")
    render(
      <AccountIdentityCell
        account={account({ photoUrl: PHOTO })}
        isSelf={false}
      />
    )

    await waitFor(() => expect(screen.getByText("DW")).toBeInTheDocument())
    expect(photo()).not.toBeInTheDocument()
  })

  test("le nom, l'identifiant et la pastille « Vous » restent à côté de la photo", async () => {
    render(
      <AccountIdentityCell account={account({ photoUrl: PHOTO })} isSelf />
    )

    await waitFor(() => expect(photo()).toBeInTheDocument())
    expect(screen.getByText("Dominic Weston")).toBeInTheDocument()
    expect(screen.getByText("dominic.weston@dynasty8.us")).toBeInTheDocument()
    expect(screen.getByText("Vous")).toBeInTheDocument()
  })
})
