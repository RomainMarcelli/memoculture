import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ExploreBoard } from "@/features/explore/components/explore-board";
import { fetchJson } from "@/lib/fetcher";

const pushMock = vi.fn();

vi.mock("@/lib/fetcher", () => ({
  fetchJson: vi.fn()
}));

vi.mock("@/store/ui-store", () => ({
  useUiStore: (selector: (state: { pushToast: typeof pushMock }) => unknown) =>
    selector({
      pushToast: pushMock
    })
}));

describe("ExploreBoard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("charge, revele et enregistre une question externe", async () => {
    vi.mocked(fetchJson)
      .mockResolvedValueOnce({
        items: [
          {
            externalId: "ext-1",
            question: "Quand l'OM a ete cree ?",
            answer: "1899",
            category: "Sport",
            difficulty: "easy",
            sourceLanguage: "fr"
          }
        ]
      } as never)
      .mockResolvedValueOnce({ id: "k1" } as never);

    render(<ExploreBoard categories={[{ id: "1", name: "Sport" }]} />);

    fireEvent.click(screen.getByRole("button", { name: "Charger" }));

    expect(await screen.findByText("Quand l'OM a ete cree ?")).toBeInTheDocument();

    const iconButtons = screen.getAllByRole("button").filter((button) => button.textContent === "");
    fireEvent.click(iconButtons[0]);
    expect(await screen.findByText("1899")).toBeInTheDocument();

    const link = screen.getAllByRole("link", { name: /Verifier sur Internet/i })[0];
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("href")).toContain("google.com/search?q=");

    fireEvent.click(iconButtons[1]);

    await waitFor(() => {
      expect(fetchJson).toHaveBeenCalledWith(
        "/api/explore/save",
        expect.objectContaining({
          method: "POST"
        })
      );
    });
  });
});
