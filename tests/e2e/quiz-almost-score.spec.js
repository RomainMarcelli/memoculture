import { test, expect } from "@playwright/test";

test("quiz: une reponse presque correcte est comptee dans le score final", async ({ page }) => {
  const email = `e2e-quiz-almost-${Date.now()}@example.com`;
  const password = "Test12345!";
  let submittedAnswers = null;

  await page.goto("/register");
  await page.getByPlaceholder("Nom (optionnel)").fill("Utilisateur Quiz Almost");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder(/Mot de passe/i).fill(password);
  await page.getByRole("button", { name: /compte/i }).click();

  await expect(page).toHaveURL(/\/dashboard/);

  await page.route("**/api/quiz/start", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        sessionId: "quiz-session-e2e",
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
    const request = route.request();
    const payload = request.postDataJSON();
    submittedAnswers = payload.answers;
    const successes = payload.answers.filter((item) => item.success).length;
    const total = payload.answers.length;
    const ratio = total === 0 ? 0 : Number((successes / total).toFixed(3));

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        score: successes,
        total,
        ratio,
        grantedBadges: []
      })
    });
  });

  await page.goto("/quiz");
  await page.getByRole("button", { name: /Lancer une session de quiz/i }).click();

  await expect(page.getByText(/Question 1\//i)).toBeVisible();
  await page.getByPlaceholder(/Ecrivez votre reponse/i).fill("Molere");
  await page.getByRole("button", { name: /Verifier ma reponse/i }).click();

  await expect(page.getByText(/Reponse presque correcte/i)).toBeVisible();
  await expect(page.getByText(/comptee comme correcte pour le score/i)).toBeVisible();

  await page.getByRole("button", { name: /Terminer le quiz|Question suivante/i }).click();
  await expect(page.getByText(/Quiz termine/i)).toBeVisible();

  await page.getByRole("button", { name: /Soumettre/i }).click();
  await expect(page.getByText(/Resultat final/i)).toBeVisible();
  await expect(page.getByText(/Reussite/i)).toBeVisible();
  await expect(page.getByText("100%")).toBeVisible();
  expect(submittedAnswers).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        knowledgeId: "k1",
        success: true,
        outcome: "almost"
      })
    ])
  );
});
