import { expect, test } from "@playwright/test";
import { t } from "../src/i18n";
import { watchForErrors } from "./helpers";

const ta = (key: Parameters<typeof t>[1]) => t("ta-IN", key);

test("a new family sets up on the phone, and it is remembered", async ({ page }) => {
  const noErrors = watchForErrors(page);

  await page.goto("/");
  await page.getByRole("link", { name: "Set up my family" }).first().click();
  await expect(page).toHaveURL(/\/start$/);
  await page.getByRole("button", { name: t("en-IN", "onb.start") }).click();

  // Language: Tamil. The screens switch to Tamil straight away.
  await expect(page.getByRole("heading", { name: /language/ })).toBeVisible();
  await page.getByRole("button", { name: /தமிழ்/ }).click();
  await expect(page.locator(".app-loading")).toHaveCount(0);
  await page.getByRole("button", { name: ta("onb.next") }).click();

  // About you: only the name is needed.
  await expect(page.getByRole("heading", { name: ta("onb.you") })).toBeVisible();
  await page.getByLabel(ta("patientName")).fill("Ravi Kumar");
  await page.getByRole("button", { name: ta("onb.next") }).click();

  // Family: add a mother who speaks Hindi.
  await expect(page.getByRole("heading", { name: ta("onb.family") })).toBeVisible();
  await page.getByLabel(ta("patientName")).fill("Kamala");
  await page.getByRole("button", { name: ta("relation.mother"), exact: true }).click();
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await page.getByLabel(ta("patientAge")).fill("70");
  await page.getByRole("button", { name: ta("addPerson"), exact: true }).click();
  await expect(page.getByText("Kamala")).toBeVisible();
  await page.getByRole("button", { name: ta("onb.finish") }).click();

  // The app opens on the phone holder's card, in Tamil.
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { name: ta("greeting").replace("{name}", "Ravi") })).toBeVisible();

  // Remembered after a reload; /start now goes straight to the app.
  await page.reload();
  await expect(page.getByRole("radio", { name: /Kamala/ })).toBeVisible();
  await page.goto("/start");
  await expect(page).toHaveURL(/\/app$/);

  // Picking Kamala makes the Speak button use her language.
  await page.getByRole("radio", { name: /Kamala/ }).click();
  await expect(page.getByRole("button", { name: t("hi-IN", "speak") })).toBeVisible();

  noErrors();
});

test("the app sends someone with no family to onboarding", async ({ page }) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/start$/);
});
