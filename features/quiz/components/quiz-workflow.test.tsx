import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QuizWorkflow } from "@/features/quiz/components/quiz-workflow";
import { fetchJson } from "@/lib/fetcher";

const gradeMock = vi.fn();
const nextMock = vi.fn();
const finishMock = vi.fn();
const resetMock = vi.fn();
const setSessionMock = vi.fn();
const pushToastMock = vi.fn();

const quizState: {
  sessionId: string | null;
  items: {
    id: string;
    title: string;
    content: string;
    answer: string;
    category: { name: string; color: string } | null;
  }[];
  index: number;
  results: Record<string, boolean>;
  details: Record<string, unknown>;
  setSession: typeof setSessionMock;
  grade: typeof gradeMock;
  next: typeof nextMock;
  finish: typeof finishMock;
  reset: typeof resetMock;
} = {
  sessionId: "session-1",
  items: [
    {
      id: "k1",
      title: "Qui a ecrit L Avare ?",
      content: "Qui a ecrit L Avare ?",
      answer: "Moliere",
      category: null
    }
  ],
  index: 0,
  results: {},
  details: {},
  setSession: setSessionMock,
  grade: gradeMock,
  next: nextMock,
  finish: finishMock,
  reset: resetMock
};

vi.mock("@/lib/fetcher", () => ({
  fetchJson: vi.fn()
}));

vi.mock("@/store/quiz-store", () => ({
  useQuizStore: () => quizState
}));

vi.mock("@/store/ui-store", () => ({
  useUiStore: (selector: (state: { pushToast: typeof pushToastMock }) => unknown) =>
    selector({
      pushToast: pushToastMock
    })
}));

describe("QuizWorkflow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    quizState.sessionId = "session-1";
    quizState.results = {};
    quizState.details = {};
    quizState.index = 0;
  });

  it("compte une reponse presque correcte comme juste dans le score", async () => {
    render(<QuizWorkflow categories={[]} />);

    fireEvent.change(screen.getByPlaceholderText("Ecrivez votre reponse"), {
      target: { value: "Molere" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Verifier ma reponse" }));

    expect(gradeMock).toHaveBeenCalledWith(
      "k1",
      expect.objectContaining({
        success: true,
        outcome: "almost"
      })
    );
    expect(await screen.findByText("Reponse presque correcte")).toBeInTheDocument();
    expect(screen.getByText(/comptee comme correcte pour le score/i)).toBeInTheDocument();
    expect(screen.getByText(/Reponse exacte:/)).toBeInTheDocument();
  });

  it("declenche Ctrl+I pour Je ne sais pas", () => {
    render(<QuizWorkflow categories={[]} />);

    fireEvent.keyDown(window, { key: "i", ctrlKey: true });

    expect(gradeMock).toHaveBeenCalledWith(
      "k1",
      expect.objectContaining({
        success: false,
        outcome: "idk"
      })
    );
  });

  it("accepte Ctrl+Entree pour verifier la reponse", () => {
    render(<QuizWorkflow categories={[]} />);

    fireEvent.change(screen.getByPlaceholderText("Ecrivez votre reponse"), {
      target: { value: "Moliere" }
    });
    fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });

    expect(gradeMock).toHaveBeenCalledWith(
      "k1",
      expect.objectContaining({
        success: true,
        outcome: "correct"
      })
    );
  });

  it("lance le mode Focus 15 min uniquement sur les cartes a revoir", async () => {
    quizState.sessionId = null;
    vi.mocked(fetchJson).mockResolvedValueOnce({
      sessionId: "s-focus",
      items: [
        {
          id: "k1",
          title: "Q1",
          content: "Q1",
          answer: "R1",
          category: null
        }
      ]
    } as never);

    render(<QuizWorkflow categories={[]} />);

    fireEvent.click(screen.getByRole("button", { name: /focus 15 min/i }));

    await waitFor(() => {
      expect(setSessionMock).toHaveBeenCalledWith(
        "s-focus",
        expect.arrayContaining([
          expect.objectContaining({
            id: "k1"
          })
        ])
      );
    });

    expect(fetchJson).toHaveBeenCalledWith(
      "/api/quiz/start",
      expect.objectContaining({
        method: "POST",
        body: expect.any(String)
      })
    );

    const [, requestInit] = vi.mocked(fetchJson).mock.calls[0];
    const payload = JSON.parse(requestInit?.body as string);
    expect(payload).toMatchObject({
      dueNow: true,
      total: 30
    });
  });
});
