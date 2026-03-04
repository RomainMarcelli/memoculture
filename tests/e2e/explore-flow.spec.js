import { test, expect } from "@playwright/test";

test("explorer des questions avec mock API et lien internet", async ({ page }) => {
  const email = `e2e-explore-${Date.now()}@example.com`;
  const password = "Test12345!";

  await page.goto("/register");
  await page.getByPlaceholder("Nom (optionnel)").fill("Utilisateur Explore E2E");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder(/Mot de passe/i).fill(password);
  await page.getByRole("button", { name: /compte/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.route("**/api/explore/questions**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        items: [
          {
            externalId: "external-1",
            question: "Quand l'OM a ete cree ?",
            answer: "1899",
            category: "Sport",
            difficulty: "easy",
            sourceLanguage: "fr"
          }
        ]
      })
    });
  });

  await page.route("**/api/explore/save", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "k-test" })
    });
  });

  await page.goto("/explore");
  await page.getByRole("button", { name: "Charger" }).click();

  await expect(page.getByText("Quand l'OM a ete cree ?")).toBeVisible();
  await expect(page.getByRole("link", { name: /Verifier sur Internet/i }).first()).toHaveAttribute("target", "_blank");

  await page.getByRole("button").nth(2).click();
  await expect(page.getByText("Quand l'OM a ete cree ?")).not.toBeVisible();
});
