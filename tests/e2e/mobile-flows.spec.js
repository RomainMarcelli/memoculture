import { test, expect, devices } from "@playwright/test";

test.use({ ...devices["Pixel 7"] });

async function registerMobileUser(page, label) {
  const email = `e2e-mobile-${label}-${Date.now()}@example.com`;
  const password = "Test12345!";

  await page.goto("/register");
  await page.getByPlaceholder("Nom (optionnel)").fill(`Utilisateur ${label}`);
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder(/Mot de passe/i).fill(password);
  await page.getByRole("button", { name: /compte/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test("mobile: footer avec bouton Plus", async ({ page }) => {
  await registerMobileUser(page, "FooterPlus");

  await expect(page.getByRole("button", { name: /Plus/i })).toBeVisible();
  await page.getByRole("button", { name: /Plus/i }).click();
  await expect(page.getByRole("link", { name: /Compte/i })).toBeVisible();
});

test("mobile: flow quiz avec reponse presque correcte", async ({ page }) => {
  await registerMobileUser(page, "QuizFlow");

  await page.route("**/api/quiz/start", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        sessionId: "quiz-mobile-session",
        items: [
          {
            id: "k1",
            title: "Qui a ecrit L Avare ?",
            content: "Qui a ecrit L Avare ?",
            answer: "Moliere",
            category: null
          }
        ]
      })
    });
  });

  await page.route("**/api/quiz/submit", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ score: 1, total: 1, ratio: 1, grantedBadges: [] })
    });
  });

  await page.goto("/quiz");
  await page.getByRole("button", { name: /Lancer une session de quiz/i }).click();
  await page.getByPlaceholder(/Ecrivez votre reponse/i).fill("Molere");
  await page.getByRole("button", { name: /Verifier ma reponse/i }).click();
  await expect(page.getByText(/Reponse presque correcte/i)).toBeVisible();

  await page.getByRole("button", { name: /Terminer le quiz|Question suivante/i }).click();
  await page.getByRole("button", { name: /Soumettre/i }).click();
  await expect(page.getByText(/Resultat final/i)).toBeVisible();
  await expect(page.getByText("100%")).toBeVisible();
});

test("mobile: daily verrouille apres une reponse", async ({ page }) => {
  await registerMobileUser(page, "DailyLock");

  await page.route("**/api/daily", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        item: {
          id: "k1",
          title: "Question mobile",
          content: "Question mobile",
          answer: "Paris",
          category: null
        }
      })
    });
  });

  await page.route("**/api/daily/answer", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        isCorrect: false,
        expectedAnswer: "Paris",
        explanation: null,
        outcome: "incorrect",
        confidence: "MEDIUM",
        locked: true,
        alreadyAnswered: false
      })
    });
  });

  await page.goto("/daily");
  await page.getByPlaceholder(/Saisissez votre reponse/i).fill("Lyon");
  await page.getByRole("button", { name: /Valider ma reponse/i }).click();

  await expect(page.getByRole("button", { name: /Question deja repondue/i })).toBeDisabled();
  await expect(page.getByText(/Reponse attendue/i)).toBeVisible();
});
