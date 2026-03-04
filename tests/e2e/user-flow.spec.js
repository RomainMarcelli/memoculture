import { test, expect } from "@playwright/test";

test("inscription -> ajout question -> daily -> deconnexion", async ({ page }) => {
  const email = `e2e-user-${Date.now()}@example.com`;
  const password = "Test12345!";

  await page.goto("/register");
  await page.getByPlaceholder("Nom (optionnel)").fill("Utilisateur E2E");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder(/Mot de passe/i).fill(password);
  await page.getByRole("button", { name: /compte/i }).click();

  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/knowledge/new");
  await page.getByPlaceholder(/En quelle annee/i).fill("En quelle annee la loi Ferry a-t-elle ete votee ?");
  await page.getByPlaceholder(/En 1882/i).fill("1882");
  await page.getByRole("button", { name: /Enregistrer la question/i }).click();

  await expect(page).toHaveURL(/\/knowledge/);
  await expect(page.getByText(/loi Ferry/i)).toBeVisible();

  await page.goto("/daily");
  await page.getByPlaceholder(/Saisissez votre reponse/i).fill("1882");
  await page.getByRole("button", { name: /Valider ma reponse/i }).click();
  await expect(page.getByText(/Bonne reponse|Reponse incorrecte/i)).toBeVisible();

  await page.getByRole("button", { name: /Profil|Utilisateur/i }).click();
  await page.getByRole("button", { name: /Se deconnecter/i }).click();
  await expect(page).toHaveURL(/\/login/);
});
