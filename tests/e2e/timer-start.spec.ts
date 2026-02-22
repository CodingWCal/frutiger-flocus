import { expect, test } from "@playwright/test"

test("timer starts counting down within 1 second after play", async ({ page }) => {
  await page.goto("/")

  const readout = page.getByTestId("timer-readout")
  await expect(readout).toBeVisible()
  const initial = await readout.textContent()

  await page.getByRole("button", { name: "Start timer" }).click()
  await expect(page.getByRole("button", { name: "Pause timer" })).toBeVisible()

  await expect
    .poll(async () => readout.textContent(), { timeout: 1200, intervals: [100, 150, 200, 250] })
    .not.toBe(initial)
})
