import { useQuizStore } from "@/store/quiz-store";

describe("quiz store", () => {
  beforeEach(() => {
    useQuizStore.getState().reset();
  });

  it("initialise et note une session", () => {
    useQuizStore.getState().setSession("s1", [
      { id: "k1", title: "q1", content: "c1", answer: "a1", category: null },
      { id: "k2", title: "q2", content: "c2", answer: "a2", category: null }
    ]);
    useQuizStore.getState().grade("k1", {
      success: true,
      candidateAnswer: "a1",
      expectedAnswer: "a1",
      outcome: "correct",
      confidence: "SURE"
    });
    useQuizStore.getState().next();

    const state = useQuizStore.getState();
    expect(state.sessionId).toBe("s1");
    expect(state.results.k1).toBe(true);
    expect(state.index).toBe(1);
  });
});
