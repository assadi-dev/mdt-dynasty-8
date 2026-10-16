import { expect, test } from "@playwright/test"

test("le back-office redirige vers la connexion sans session", async ({
  page,
}) => {
  await page.goto("/tableau-de-bord/comptes")
  const url = new URL(page.url())
  expect(url.pathname).toBe("/connexion")
  expect(url.searchParams.get("callbackUrl")).toBe("/tableau-de-bord/comptes")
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
