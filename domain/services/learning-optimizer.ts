import type { AnswerOutcome } from "@/domain/services/review-grade";

export type SmartDailyGoal = {
  answersTarget: number;
  newCardsTarget: number;
  dueReviewsTarget: number;
  calibration: "light" | "balanced" | "intense";
};

type SmartDailyGoalInput = {
  dueNowCount: number;
  recentAverageAnswers: number;
};

export type ReminderSuggestion = {
  hour: number;
  label: string;
  confidence: "low" | "medium" | "high";
};

export type CategoryGapInput = {
  id: string;
  name: string;
  total: number;
  dueCount: number;
  successRate: number;
};

export type CategoryGap = CategoryGapInput & {
  dueRatio: number;
  weaknessScore: number;
};

export type RecoveryPlanDay = {
  dayOffset: number;
  focusCategory: string;
  dueReviews: number;
  newCards: number;
  totalAnswers: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function computeSmartDailyGoal(input: SmartDailyGoalInput): SmartDailyGoal {
  const duePressure = clamp(Math.round(input.dueNowCount * 0.6) + 2, 4, 36);
  const pace = input.recentAverageAnswers > 0 ? Math.round((duePressure + input.recentAverageAnswers) / 2) : duePressure;
  const answersTarget = clamp(pace, 6, 40);
  const dueReviewsTarget = clamp(Math.round(answersTarget * 0.8), 4, 32);
  const newCardsTarget = clamp(answersTarget - dueReviewsTarget, 1, 10);

  const calibration = answersTarget >= 26 ? "intense" : answersTarget >= 14 ? "balanced" : "light";

  return {
    answersTarget,
    newCardsTarget,
    dueReviewsTarget,
    calibration
  };
}

function outcomeWeight(outcome: AnswerOutcome) {
  if (outcome === "correct") return 1;
  if (outcome === "almost") return 0.7;
  if (outcome === "incorrect") return 0.2;
  return 0.1;
}

export function suggestReminderHour(entries: Array<{ answeredAt: Date; outcome: AnswerOutcome }>): ReminderSuggestion {
  if (entries.length === 0) {
    return { hour: 19, label: "19h00", confidence: "low" };
  }

  const byHour = new Map<number, { attempts: number; score: number }>();
  for (const entry of entries) {
    const hour = entry.answeredAt.getHours();
    const current = byHour.get(hour) ?? { attempts: 0, score: 0 };
    current.attempts += 1;
    current.score += outcomeWeight(entry.outcome);
    byHour.set(hour, current);
  }

  const ranked = Array.from(byHour.entries()).map(([hour, stat]) => ({
    hour,
    attempts: stat.attempts,
    weightedAverage: stat.score / stat.attempts
  }));

  ranked.sort((a, b) => {
    if (b.weightedAverage !== a.weightedAverage) return b.weightedAverage - a.weightedAverage;
    return b.attempts - a.attempts;
  });

  const best = ranked[0];
  const confidence = best.attempts >= 12 ? "high" : best.attempts >= 6 ? "medium" : "low";
  return {
    hour: best.hour,
    label: `${String(best.hour).padStart(2, "0")}h00`,
    confidence
  };
}

export function detectKnowledgeGaps(categories: CategoryGapInput[]) {
  const gaps = categories
    .filter((category) => category.total > 0)
    .map((category) => {
      const dueRatio = category.dueCount / category.total;
      const weaknessScore = (1 - category.successRate) * 0.65 + dueRatio * 0.35;
      return {
        ...category,
        dueRatio: Number(dueRatio.toFixed(3)),
        weaknessScore: Number(weaknessScore.toFixed(3))
      } satisfies CategoryGap;
    })
    .filter((category) => category.weaknessScore >= 0.45 || category.successRate < 0.62)
    .sort((a, b) => b.weaknessScore - a.weaknessScore);

  return gaps;
}

export function buildSevenDayRecoveryPlan(input: {
  gaps: CategoryGap[];
  goal: SmartDailyGoal;
}): RecoveryPlanDay[] {
  const topGaps = input.gaps.slice(0, 3);
  const fallback = topGaps.length > 0 ? topGaps : [{ name: "General" } as CategoryGap];

  return Array.from({ length: 7 }).map((_, dayOffset) => {
    const focus = fallback[dayOffset % fallback.length];
    const dueReviews = clamp(Math.round(input.goal.dueReviewsTarget * 0.75), 3, 28);
    const newCards = clamp(Math.round(input.goal.newCardsTarget * 0.75), 1, 8);
    return {
      dayOffset,
      focusCategory: focus.name,
      dueReviews,
      newCards,
      totalAnswers: dueReviews + newCards
    };
  });
}

export type ProgressiveTrackLevel = {
  level: number;
  required: number;
  mastered: number;
  progress: number;
  completed: boolean;
  unlocked: boolean;
};

export function computeProgressiveTrackLevels(
  items: Array<{ difficulty: number | null; successRate: number; repetitionLevel: number }>
) {
  const levels: ProgressiveTrackLevel[] = [];
  let previousCompleted = true;

  for (let level = 1; level <= 5; level += 1) {
    const eligible = items.filter((item) => (item.difficulty ?? 1) <= level);
    const required = clamp(Math.ceil(Math.max(3, eligible.length * 0.6)), 3, 18);
    const mastered = eligible.filter(
      (item) => item.successRate >= 0.7 && item.repetitionLevel >= Math.max(1, level - 1)
    ).length;
    const progress = required > 0 ? Math.min(1, mastered / required) : 0;
    const completed = mastered >= required;
    const unlocked = level === 1 ? true : previousCompleted;

    levels.push({
      level,
      required,
      mastered,
      progress: Number(progress.toFixed(3)),
      completed,
      unlocked
    });

    previousCompleted = completed;
  }

  const currentLevel = levels.find((level) => level.unlocked && !level.completed)?.level ?? 5;
  return { levels, currentLevel };
}
