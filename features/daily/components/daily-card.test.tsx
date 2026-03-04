import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { DailyCard } from "@/features/daily/components/daily-card";
import { fetchJson } from "@/lib/fetcher";

vi.mock("@/lib/fetcher", () => ({
  fetchJson: vi.fn()
}));

describe("DailyCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("valide une reponse et affiche le retour", async () => {
    vi.mocked(fetchJson).mockResolvedValueOnce({
      isCorrect: false,
      expectedAnswer: "1882",
      explanation: null,
      outcome: "incorrect",
      confidence: "MEDIUM",
      locked: true,
      alreadyAnswered: false
    });

    render(
      <DailyCard
        item={{
          id: "k1",
          title: "En quelle annee ?",
          content: "Question test",
          category: { name: "Histoire" }
        }}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("Saisissez votre reponse"), { target: { value: "1900" } });
    fireEvent.click(screen.getByText("Valider ma reponse"));

    expect(await screen.findByText("Reponse incorrecte")).toBeInTheDocument();
    expect(screen.getByText(/Reponse attendue/)).toBeInTheDocument();
  });

  it("accepte le raccourci Ctrl+I pour Je ne sais pas", async () => {
    vi.mocked(fetchJson).mockResolvedValueOnce({
      isCorrect: false,
      expectedAnswer: "1882",
      explanation: null,
      outcome: "idk",
      confidence: "GUESS",
      locked: true,
      alreadyAnswered: false
    });

    render(
      <DailyCard
        item={{
          id: "k1",
          title: "En quelle annee ?",
          content: "Question test",
          category: { name: "Histoire" }
        }}
      />
    );

    fireEvent.keyDown(window, { key: "i", ctrlKey: true });

    expect(await screen.findByText("Pas de reponse donnee")).toBeInTheDocument();

    expect(fetchJson).toHaveBeenCalledWith(
      "/api/daily/answer",
      expect.objectContaining({
        method: "POST",
        body: expect.any(String)
      })
    );
    const [, requestInit] = vi.mocked(fetchJson).mock.calls[0];
    const payload = JSON.parse(requestInit?.body as string);
    expect(payload.idk).toBe(true);
    expect(payload.answer).toBe("Je ne sais pas");
  });

  it("accepte le raccourci Ctrl+Entree pour valider la reponse", async () => {
    vi.mocked(fetchJson).mockResolvedValueOnce({
      isCorrect: true,
      expectedAnswer: "1882",
      explanation: null,
      outcome: "correct",
      confidence: "MEDIUM",
      locked: true,
      alreadyAnswered: false
    });

    render(
      <DailyCard
        item={{
          id: "k1",
          title: "En quelle annee ?",
          content: "Question test",
          category: { name: "Histoire" }
        }}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("Saisissez votre reponse"), { target: { value: "1882" } });
    fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });

    expect(await screen.findByText("Bonne reponse")).toBeInTheDocument();

    expect(fetchJson).toHaveBeenCalledWith(
      "/api/daily/answer",
      expect.objectContaining({
        method: "POST",
        body: expect.any(String)
      })
    );
    const [, requestInit] = vi.mocked(fetchJson).mock.calls[0];
    const payload = JSON.parse(requestInit?.body as string);
    expect(payload.idk).toBe(false);
    expect(payload.answer).toBe("1882");
  });
});
