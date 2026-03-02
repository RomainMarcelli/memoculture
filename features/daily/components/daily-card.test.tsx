import { fireEvent, render, screen } from "@testing-library/react";
import { DailyCard } from "@/features/daily/components/daily-card";

vi.mock("lottie-react", () => ({
  default: () => <div data-testid="lottie-mock" />
}));

describe("DailyCard", () => {
  it("révèle la réponse après clic", async () => {
    render(
      <DailyCard
        item={{
          id: "k1",
          title: "Question test",
          content: "Contenu test",
          answer: "Réponse test",
          category: { name: "Histoire" },
          difficulty: 3
        }}
      />
    );

    expect(screen.queryByText("Réponse test")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Révéler la réponse"));
    expect(await screen.findByText("Réponse test")).toBeInTheDocument();
  });
});
