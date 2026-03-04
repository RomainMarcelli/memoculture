import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { KnowledgeForm } from "@/features/knowledge/components/knowledge-form";
import { fetchJson } from "@/lib/fetcher";

const pushMock = vi.fn();
const routerPushMock = vi.fn();
const routerRefreshMock = vi.fn();

vi.mock("@/lib/fetcher", () => ({
  fetchJson: vi.fn()
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: routerPushMock,
    refresh: routerRefreshMock
  })
}));

vi.mock("@/store/ui-store", () => ({
  useUiStore: (selector: (state: { pushToast: typeof pushMock }) => unknown) =>
    selector({
      pushToast: pushMock
    })
}));

describe("KnowledgeForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("affiche une erreur si les donnees ne passent pas la validation", async () => {
    render(<KnowledgeForm categories={[]} />);

    fireEvent.change(screen.getByPlaceholderText("En quelle annee l'ecole est devenue obligatoire ?"), {
      target: { value: "abc" }
    });
    fireEvent.change(screen.getByPlaceholderText("En 1882 par la loi Ferry."), {
      target: { value: "ok" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer la question" }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalled();
    });
    expect(fetchJson).not.toHaveBeenCalled();
  });

  it("soumet et redirige apres creation reussie", async () => {
    vi.mocked(fetchJson).mockResolvedValueOnce({ id: "k1" } as never);

    render(
      <KnowledgeForm
        categories={[
          { id: "c1", name: "Histoire" },
          { id: "c2", name: "Sciences" }
        ]}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("En quelle annee l'ecole est devenue obligatoire ?"), {
      target: { value: "Question de test longue" }
    });
    fireEvent.change(screen.getByPlaceholderText("En 1882 par la loi Ferry."), {
      target: { value: "Reponse test" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer la question" }));

    await waitFor(() => {
      expect(fetchJson).toHaveBeenCalledTimes(1);
    });
    expect(routerPushMock).toHaveBeenCalledWith("/knowledge");
    expect(routerRefreshMock).toHaveBeenCalled();
  });
});
