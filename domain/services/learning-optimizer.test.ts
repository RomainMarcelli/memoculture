import {
  buildSevenDayRecoveryPlan,
  computeProgressiveTrackLevels,
  computeSmartDailyGoal,
  detectKnowledgeGaps,
  suggestReminderHour
} from "@/domain/services/learning-optimizer";

describe("learning-optimizer", () => {
  it("calcule un objectif journalier intelligent", () => {
    const goal = computeSmartDailyGoal({
      dueNowCount: 20,
      recentAverageAnswers: 14
    });

    expect(goal.answersTarget).toBeGreaterThanOrEqual(10);
    expect(goal.dueReviewsTarget).toBeGreaterThan(goal.newCardsTarget);
  });

  it("suggere une heure de rappel selon les meilleures performances", () => {
    const suggested = suggestReminderHour([
      { answeredAt: new Date(2026, 2, 1, 8, 0, 0), outcome: "incorrect" },
      { answeredAt: new Date(2026, 2, 1, 19, 0, 0), outcome: "correct" },
      { answeredAt: new Date(2026, 2, 2, 19, 20, 0), outcome: "almost" },
      { answeredAt: new Date(2026, 2, 3, 19, 40, 0), outcome: "correct" }
    ]);

    expect(suggested.hour).toBe(19);
  });

  it("detecte les categories sous-performantes", () => {
    const gaps = detectKnowledgeGaps([
      { id: "c1", name: "Histoire", total: 20, dueCount: 12, successRate: 0.52 },
      { id: "c2", name: "Sciences", total: 15, dueCount: 1, successRate: 0.83 }
    ]);

    expect(gaps).toHaveLength(1);
    expect(gaps[0].name).toBe("Histoire");
  });

  it("construit un plan de rattrapage sur 7 jours", () => {
    const plan = buildSevenDayRecoveryPlan({
      gaps: [{ id: "c1", name: "Histoire", total: 20, dueCount: 12, successRate: 0.52, dueRatio: 0.6, weaknessScore: 0.7 }],
      goal: {
        answersTarget: 18,
        dueReviewsTarget: 14,
        newCardsTarget: 4,
        calibration: "balanced"
      }
    });

    expect(plan).toHaveLength(7);
    expect(plan[0].focusCategory).toBe("Histoire");
    expect(plan[0].totalAnswers).toBeGreaterThan(0);
  });

  it("calcule les paliers d'un parcours thematique progressif", () => {
    const track = computeProgressiveTrackLevels([
      { difficulty: 1, successRate: 0.9, repetitionLevel: 1 },
      { difficulty: 2, successRate: 0.8, repetitionLevel: 2 },
      { difficulty: 3, successRate: 0.55, repetitionLevel: 0 },
      { difficulty: 4, successRate: 0.4, repetitionLevel: 0 }
    ]);

    expect(track.levels).toHaveLength(5);
    expect(track.currentLevel).toBeGreaterThanOrEqual(1);
  });
});
