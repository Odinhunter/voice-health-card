import { expect, test } from "@playwright/test";
import { watchForErrors } from "./helpers";

test("Ramesh's checked lab report is on the doctor card, with its original", async ({ page }) => {
  const done = watchForErrors(page);
  await page.goto("/app?sample=1");
  await page.getByRole("radio", { name: /Ramesh/ }).click();
  await page.getByRole("button", { name: "Doctor card" }).click();
  await expect(page.getByRole("heading", { name: "From reports" })).toBeVisible();
  await expect(page.getByText("HbA1c: 7.8 %")).toBeVisible();
  await expect(page.getByText("high for printed range").first()).toBeVisible();
  await expect(page.getByText("Range on report: 4.0 - 5.6")).toBeVisible();
  await expect(page.getByText(/Diagnosis on paper: Type 2 diabetes/)).toBeVisible();
  await page.getByRole("button", { name: "Original" }).click();
  await expect(page.getByRole("img", { name: "Test report photo" })).toBeVisible();
  done();
});

test("a photo is saved on the phone at once, kept after a reload, refused twice, and can be deleted", async ({ page }) => {
  const done = watchForErrors(page);
  await page.goto("/app?sample=1");
  // A real JPEG to add: a picture of the page itself.
  const photo = await page.screenshot({ type: "jpeg", quality: 80 });

  await page.getByRole("radio", { name: /Rohan/ }).click();
  await page.getByRole("button", { name: /Rohan's health history/i }).click();
  await page.getByRole("button", { name: /Old papers/ }).click();
  await expect(page.getByText("No papers yet.")).toBeVisible();

  await page.locator('input[type="file"][multiple]').setInputFiles({ name: "report.jpg", mimeType: "image/jpeg", buffer: photo });
  // One photo opens its paper. No key here, so it is saved and waits to be read.
  await expect(page.getByText("Reading needs a connection to the server", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("Add another page")).toBeVisible();

  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByText(/^Paper added/)).toBeVisible();
  await expect(page.getByText("Saved on this phone", { exact: true })).toBeVisible();

  // The same photo again is refused.
  await page.locator('input[type="file"][multiple]').setInputFiles({ name: "again.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(page.getByRole("alert").filter({ hasText: "This photo is already saved." })).toBeVisible();

  // The doctor card says a paper is waiting for the family to check.
  await page.reload();
  await page.getByRole("button", { name: "Doctor card" }).click();
  await expect(page.getByText("1 more paper not yet checked by the family")).toBeVisible();

  // Kept after the reload; delete asks once more.
  await page.getByRole("button", { name: "Home" }).first().click();
  await page.getByRole("button", { name: /Rohan's health history/i }).click();
  await expect(page.getByRole("button", { name: /Old papers/ })).toContainText("1 saved");
  await page.getByRole("button", { name: /Old papers/ }).click();
  await page.getByText(/^Paper added/).click();
  await page.getByRole("button", { name: "Delete this paper" }).click();
  await page.getByRole("button", { name: "Tap again to delete it" }).click();
  await expect(page.getByText("No papers yet.")).toBeVisible();
  done();
});
