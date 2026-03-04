"use client";

import { create } from "zustand";
import type { AnswerConfidence, AnswerOutcome } from "@/domain/services/review-grade";

export type QuizItem = {
  id: string;
  title: string;
  content: string;
  answer: string;
  category: { name: string; color: string } | null;
};

export type QuizAnswerDetail = {
  success: boolean;
  candidateAnswer: string;
  expectedAnswer: string;
  outcome: AnswerOutcome;
  confidence: AnswerConfidence;
};

type QuizState = {
  sessionId: string | null;
  items: QuizItem[];
  index: number;
  results: Record<string, boolean>;
  details: Record<string, QuizAnswerDetail>;
  setSession: (sessionId: string, items: QuizItem[]) => void;
  grade: (knowledgeId: string, detail: QuizAnswerDetail) => void;
  next: () => void;
  finish: () => void;
  reset: () => void;
};

const initialState = {
  sessionId: null,
  items: [],
  index: 0,
  results: {},
  details: {}
};

export const useQuizStore = create<QuizState>((set) => ({
  ...initialState,
  setSession(sessionId, items) {
    set({ sessionId, items, index: 0, results: {}, details: {} });
  },
  grade(knowledgeId, detail) {
    set((state) => ({
      results: { ...state.results, [knowledgeId]: detail.success },
      details: { ...state.details, [knowledgeId]: detail }
    }));
  },
  next() {
    set((state) => ({ index: Math.min(state.items.length, state.index + 1) }));
  },
  finish() {
    set((state) => ({ index: state.items.length }));
  },
  reset() {
    set(initialState);
  }
}));
