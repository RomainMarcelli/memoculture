import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { DailyCard } from "@/features/daily/components/daily-card";
import { fetchJson } from "@/lib/fetcher";

vi.mock("@/lib/fetcher", () => ({
  fetchJson: vi.fn()
}));

describe("DailyCard", () => {
  it("valide une reponse et affiche le retour", async () => {
    vi.mocked(fetchJson).mockResolvedValueOnce({
      isCorrect: false,
      expectedAnswer: "1882"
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
});
