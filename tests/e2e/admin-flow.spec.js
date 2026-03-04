import { test, expect } from "@playwright/test";

const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "r.marcelli31@gmail.com";
const adminPassword = process.env.E2E_ADMIN_PASSWORD;

test.describe("admin", () => {
  test.skip(!adminPassword, "Definir E2E_ADMIN_PASSWORD pour executer les tests admin.");

  test("connexion admin et acces au panneau de gestion utilisateurs", async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("Email").fill(adminEmail);
    await page.getByPlaceholder(/Mot de passe/i).fill(adminPassword);
    await page.getByRole("button", { name: /Se connecter/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/settings");
    await expect(page.getByText(/Administration des utilisateurs/i)).toBeVisible();
    await expect(page.getByText(/Definissez qui peut seulement jouer/i)).toBeVisible();
  });
});
