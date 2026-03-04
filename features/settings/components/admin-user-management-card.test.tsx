import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AdminUserManagementCard } from "@/features/settings/components/admin-user-management-card";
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

describe("AdminUserManagementCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ne rend rien si invisible", () => {
    const { container } = render(<AdminUserManagementCard visible={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("charge les utilisateurs puis met a jour un role", async () => {
    vi.mocked(fetchJson)
      .mockResolvedValueOnce({
        items: [{ id: "u1", email: "player@example.com", name: "Player", role: "PLAYER", createdAt: "2026-01-01" }]
      } as never)
      .mockResolvedValueOnce({ id: "u1", role: "CREATOR" } as never);

    render(<AdminUserManagementCard visible />);

    expect(await screen.findByText("player@example.com")).toBeInTheDocument();

    fireEvent.change(screen.getByDisplayValue("Joueur"), { target: { value: "CREATOR" } });
    fireEvent.click(screen.getByRole("button", { name: "Sauvegarder" }));

    await waitFor(() => {
      expect(fetchJson).toHaveBeenLastCalledWith(
        "/api/admin/users/u1/role",
        expect.objectContaining({
          method: "PATCH"
        })
      );
    });
  });
});
