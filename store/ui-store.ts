"use client";

import { create } from "zustand";

type ToastItem = {
  id: string;
  message: string;
  type: "success" | "error" | "info";
};

type UiState = {
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  removeToast: (id: string) => void;
  knowledgeView: "card" | "list";
  setKnowledgeView: (view: "card" | "list") => void;
};

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  pushToast(toast) {
    const id = crypto.randomUUID();
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) }));
    }, 2600);
  },
  removeToast(id) {
    set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) }));
  },
  knowledgeView: "card",
  setKnowledgeView(view) {
    set({ knowledgeView: view });
  }
}));
