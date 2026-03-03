"use client";

import { create } from "zustand";

export type QuizItem = {
  id: string;
  title: string;
  content: string;
  answer: string;
  category: { name: string; color: string } | null;
};

type QuizState = {
  sessionId: string | null;
  items: QuizItem[];
  index: number;
  results: Record<string, boolean>;
  setSession: (sessionId: string, items: QuizItem[]) => void;
  grade: (knowledgeId: string, success: boolean) => void;
  next: () => void;
  reset: () => void;
};

const initialState = {
  sessionId: null,
  items: [],
  index: 0,
  results: {}
};

export const useQuizStore = create<QuizState>((set) => ({
  ...initialState,
  setSession(sessionId, items) {
    set({ sessionId, items, index: 0, results: {} });
  },
  grade(knowledgeId, success) {
    set((state) => ({ results: { ...state.results, [knowledgeId]: success } }));
  },
  next() {
    set((state) => ({ index: Math.min(state.items.length, state.index + 1) }));
  },
  reset() {
    set(initialState);
  }
}));
