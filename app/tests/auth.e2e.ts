import { expect, test } from "@playwright/test"

import {
  adminAccountExists,
  NO_ADMIN_REASON,
} from "@/tests/helpers/admin-state"

test("le back-office redirige vers la connexion sans session", async ({
  page,
  request,
}) => {
  // Sans Admin, la chaîne continue jusqu'à `/creer-admin` : ce test ne s'applique pas.
  test.skip(!(await adminAccountExists(request)), NO_ADMIN_REASON)
  // Le proxy protège `/dashboard/*` (cf. `matcher` de `proxy.ts`) et garde la destination.
  await page.goto("/dashboard/comptes")
  const url = new URL(page.url())
  expect(url.pathname).toBe("/connexion")
  expect(url.searchParams.get("callbackUrl")).toBe("/dashboard/comptes")
})

test("l'API d'auth répond", async ({ request }) => {
  const response = await request.get("/api/auth/ok")
  expect(response.ok()).toBe(true)
  expect(await response.json()).toEqual({ ok: true })
})

test("l'inscription publique est désactivée", async ({ request, baseURL }) => {
  const response = await request.post("/api/auth/sign-up/email", {
    headers: { origin: baseURL! },
    data: {
      email: "intrus@dynasty8.us",
      password: "Intrus-Password-1",
      name: "Intrus",
    },
  })
  expect(response.ok()).toBe(false)
  expect((await response.json()).code).toBe("EMAIL_PASSWORD_SIGN_UP_DISABLED")
})
