import { useUiStore } from "@/store/ui-store";

describe("ui store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useUiStore.setState({ toasts: [] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("ajoute puis retire automatiquement un toast", () => {
    useUiStore.getState().pushToast({ message: "ok", type: "success" });
    expect(useUiStore.getState().toasts).toHaveLength(1);

    vi.advanceTimersByTime(2600);
    expect(useUiStore.getState().toasts).toHaveLength(0);
  });
});
