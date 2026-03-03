"use client";

import { useMemo, useState } from "react";
import { BrainCircuit, Play, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { fetchJson } from "@/lib/fetcher";
import { useQuizStore } from "@/store/quiz-store";
import { useUiStore } from "@/store/ui-store";

type Category = {
  id: string;
  name: string;
};

type StartResponse = {
  sessionId: string;
  items: {
    id: string;
    title: string;
    content: string;
    answer: string;
    category: { name: string; color: string } | null;
  }[];
};

type SubmitResponse = {
  score: number;
  total: number;
  ratio: number;
};

type Props = {
  categories: Category[];
};

export function QuizWorkflow({ categories }: Props) {
  const { sessionId, items, index, results, setSession, grade, next, reset } = useQuizStore();
  const pushToast = useUiStore((state) => state.pushToast);
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState({
    categoryId: "",
    difficulty: "",
    total: "10"
  });
  const [submitted, setSubmitted] = useState<SubmitResponse | null>(null);
  const [revealed, setRevealed] = useState(false);

  const current = items[index];
  const done = index >= items.length && items.length > 0;
  const ratio = useMemo(() => {
    const entries = Object.values(results);
    if (entries.length === 0) return 0;
    return Math.round((entries.filter(Boolean).length / entries.length) * 100);
  }, [results]);

  async function startQuiz() {
    setLoading(true);
    try {
      const response = await fetchJson<StartResponse>("/api/quiz/start", {
        method: "POST",
        body: JSON.stringify({
          categoryId: config.categoryId || undefined,
          difficulty: config.difficulty ? Number(config.difficulty) : undefined,
          total: Number(config.total)
        })
      });
      if (response.items.length === 0) {
        pushToast({ message: "Aucune question disponible", type: "info" });
        return;
      }
      setSession(response.sessionId, response.items);
      setRevealed(false);
      setSubmitted(null);
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function submitQuiz() {
    if (!sessionId) return;
    setLoading(true);
    try {
      const response = await fetchJson<SubmitResponse>("/api/quiz/submit", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          answers: Object.entries(results).map(([knowledgeId, success]) => ({
            knowledgeId,
            success
          }))
        })
      });
      setSubmitted(response);
      pushToast({ message: "Quiz enregistré", type: "success" });
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  if (!sessionId) {
    return (
      <Card className="space-y-4 p-5">
        <div>
          <CardTitle>Configurer le quiz</CardTitle>
          <CardDescription>Sélectionnez vos paramètres et lancez une session.</CardDescription>
        </div>
        <Select value={config.categoryId} onChange={(event) => setConfig((s) => ({ ...s, categoryId: event.target.value }))}>
          <option value="">Toutes catégories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-2">
          <Select value={config.difficulty} onChange={(event) => setConfig((s) => ({ ...s, difficulty: event.target.value }))}>
            <option value="">Toutes difficultés</option>
            {[1, 2, 3, 4, 5].map((item) => (
              <option key={item} value={item}>
                Niveau {item}
              </option>
            ))}
          </Select>
          <Select value={config.total} onChange={(event) => setConfig((s) => ({ ...s, total: event.target.value }))}>
            {[5, 10, 15, 20].map((item) => (
              <option key={item} value={item}>
                {item} questions
              </option>
            ))}
          </Select>
        </div>
        <Button className="w-full" onClick={startQuiz} disabled={loading}>
          <Play className="mr-2 h-4 w-4" />
          Lancer le quiz
        </Button>
      </Card>
    );
  }

  if (done && submitted) {
    return (
      <Card className="space-y-4 p-5">
        <CardTitle>Résultat final</CardTitle>
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-900/70 p-3 text-center">
            <p className="text-xs text-slate-400">Score</p>
            <p className="text-lg font-semibold">{submitted.score}</p>
          </div>
          <div className="rounded-xl bg-slate-900/70 p-3 text-center">
            <p className="text-xs text-slate-400">Total</p>
            <p className="text-lg font-semibold">{submitted.total}</p>
          </div>
          <div className="rounded-xl bg-slate-900/70 p-3 text-center">
            <p className="text-xs text-slate-400">Réussite</p>
            <p className="text-lg font-semibold">{Math.round(submitted.ratio * 100)}%</p>
          </div>
        </div>
        <Button
          className="w-full"
          onClick={() => {
            reset();
            setSubmitted(null);
          }}
        >
          Recommencer
        </Button>
      </Card>
    );
  }

  if (!current) {
    return (
      <Card className="space-y-3 p-5">
        <CardTitle>Quiz terminé</CardTitle>
        <CardDescription>Soumettre les résultats pour enregistrer la session.</CardDescription>
        <Button className="w-full" disabled={loading} onClick={submitQuiz}>
          <Send className="mr-2 h-4 w-4" />
          Soumettre
        </Button>
      </Card>
    );
  }

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center justify-between">
        <Badge>
          Question {index + 1}/{items.length}
        </Badge>
        <Badge>Score actuel: {ratio}%</Badge>
      </div>
      <CardTitle>{current.title}</CardTitle>
      <CardDescription>{current.content}</CardDescription>

      {revealed ? <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-3 text-sm">{current.answer}</div> : null}

      {!revealed ? (
        <Button variant="secondary" className="w-full" onClick={() => setRevealed(true)}>
          <BrainCircuit className="mr-2 h-4 w-4" />
          Révéler la réponse
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="danger"
            onClick={() => {
              grade(current.id, false);
              setRevealed(false);
              next();
            }}
          >
            Mauvaise
          </Button>
          <Button
            variant="accent"
            onClick={() => {
              grade(current.id, true);
              setRevealed(false);
              next();
            }}
          >
            Bonne
          </Button>
        </div>
      )}
    </Card>
  );
}
