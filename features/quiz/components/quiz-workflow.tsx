"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, HelpCircle, Play, Send, XCircle } from "lucide-react";
import { evaluateAnswer, normalizeAnswer, type AnswerOutcome } from "@/domain/services/answer-normalization";
import type { AnswerConfidence } from "@/domain/services/review-grade";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

type FeedbackToken = {
  token: string;
  different: boolean;
};

type FeedbackState = {
  outcome: AnswerOutcome | "idk";
  expectedAnswer: string;
  candidateAnswer: string;
  expectedDiff: FeedbackToken[];
};

type Props = {
  categories: Category[];
  initialSetup?: {
    mixMode?: boolean;
    examMode?: boolean;
    total?: number;
    durationSeconds?: number;
  };
};

const confidenceOptions: Array<{ value: AnswerConfidence; label: string }> = [
  { value: "SURE", label: "Sur" },
  { value: "MEDIUM", label: "Moyen" },
  { value: "GUESS", label: "Au hasard" }
];

function buildExpectedDiff(expected: string, candidate: string) {
  const candidateTokens = new Set(
    candidate
      .split(/\s+/)
      .map((token) => normalizeAnswer(token))
      .filter(Boolean)
  );

  return expected
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => ({
      token,
      different: !candidateTokens.has(normalizeAnswer(token))
    }));
}

function formatTimeLeft(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function QuizWorkflow({ categories, initialSetup }: Props) {
  const { sessionId, items, index, results, details, setSession, grade, next, finish, reset } = useQuizStore();
  const pushToast = useUiStore((state) => state.pushToast);
  const autoStartedRef = useRef(false);

  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState({
    categoryId: "",
    difficulty: "",
    total: "10",
    mixMode: false,
    examMode: false
  });
  const [submitted, setSubmitted] = useState<SubmitResponse | null>(null);
  const [answerDraft, setAnswerDraft] = useState("");
  const [confidence, setConfidence] = useState<AnswerConfidence>("MEDIUM");
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number | null>(null);
  const [timeExpired, setTimeExpired] = useState(false);
  const [isExamSession, setIsExamSession] = useState(false);

  const current = items[index];
  const done = index >= items.length && items.length > 0;
  const showFinal = submitted && (done || timeExpired);
  const ratio = useMemo(() => {
    const entries = Object.values(results);
    if (entries.length === 0) return 0;
    return Math.round((entries.filter(Boolean).length / entries.length) * 100);
  }, [results]);

  const histoireCategory = useMemo(
    () => categories.find((category) => normalizeAnswer(category.name).includes("histoire")),
    [categories]
  );

  useEffect(() => {
    if (!sessionId || submitted || timeExpired || timeLeftSeconds === null || timeLeftSeconds <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeftSeconds((currentValue) => {
        if (currentValue === null) return null;
        return Math.max(0, currentValue - 1);
      });
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [sessionId, submitted, timeExpired, timeLeftSeconds]);

  async function submitQuiz() {
    if (!sessionId) return;
    setLoading(true);
    try {
      const payloadAnswers = Object.entries(results).map(([knowledgeId, success]) => {
        const detail = details[knowledgeId];
        return {
          knowledgeId,
          success,
          candidateAnswer: detail?.candidateAnswer,
          expectedAnswer: detail?.expectedAnswer,
          outcome: detail?.outcome,
          confidence: detail?.confidence
        };
      });

      const response = await fetchJson<SubmitResponse>("/api/quiz/submit", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          answers: payloadAnswers
        })
      });
      setSubmitted(response);
      pushToast({ message: "Quiz enregistre", type: "success" });
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!sessionId || submitted || timeExpired || timeLeftSeconds !== 0) {
      return;
    }

    setTimeExpired(true);
    finish();
    void submitQuiz();
  }, [finish, sessionId, submitted, timeExpired, timeLeftSeconds]);

  async function startQuiz(options?: {
    categoryId?: string | null;
    difficulty?: number | null;
    total?: number;
    durationSeconds?: number;
    dueNow?: boolean;
    mixMode?: boolean;
    examMode?: boolean;
  }) {
    setLoading(true);
    try {
      const payload = {
        categoryId:
          options?.categoryId === null
            ? undefined
            : (options?.categoryId ?? config.categoryId) || undefined,
        difficulty:
          options?.difficulty === null
            ? undefined
            : (options?.difficulty ?? (config.difficulty ? Number(config.difficulty) : undefined)),
        dueNow: Boolean(options?.dueNow),
        mixMode: options?.mixMode ?? config.mixMode,
        total: options?.total ?? Number(config.total)
      };
      const response = await fetchJson<StartResponse>("/api/quiz/start", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      if (response.items.length === 0) {
        pushToast({ message: "Aucune question disponible", type: "info" });
        return;
      }
      setSession(response.sessionId, response.items);
      setSubmitted(null);
      setAnswerDraft("");
      setFeedback(null);
      setConfidence("MEDIUM");
      setTimeExpired(false);
      const examEnabled = Boolean(options?.examMode ?? config.examMode);
      setTimeLeftSeconds(options?.durationSeconds ?? (examEnabled ? 10 * 60 : null));
      setIsExamSession(examEnabled);
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!initialSetup || sessionId || autoStartedRef.current) {
      return;
    }

    autoStartedRef.current = true;
    void startQuiz({
      total: initialSetup.total,
      durationSeconds: initialSetup.durationSeconds,
      mixMode: initialSetup.mixMode,
      examMode: initialSetup.examMode
    });
  }, [initialSetup, sessionId]);

  function submitCurrentAnswer() {
    if (!current || feedback || loading) return;

    if (!answerDraft.trim()) {
      pushToast({ message: "Saisissez une reponse", type: "error" });
      return;
    }

    const evaluation = evaluateAnswer({
      expected: current.answer,
      candidate: answerDraft
    });

    const success = evaluation.outcome !== "incorrect";
    grade(current.id, {
      success,
      candidateAnswer: answerDraft,
      expectedAnswer: current.answer,
      outcome: evaluation.outcome,
      confidence
    });

    if (isExamSession) {
      setAnswerDraft("");
      setConfidence("MEDIUM");
      if (index + 1 >= items.length) {
        finish();
        void submitQuiz();
      } else {
        next();
      }
      return;
    }

    setFeedback({
      outcome: evaluation.outcome,
      expectedAnswer: current.answer,
      candidateAnswer: answerDraft,
      expectedDiff: buildExpectedDiff(current.answer, answerDraft)
    });
  }

  function validateCurrentAnswer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitCurrentAnswer();
  }

  function submitIdk() {
    if (!current || feedback || loading) return;

    const idkAnswer = "Je ne sais pas";
    grade(current.id, {
      success: false,
      candidateAnswer: idkAnswer,
      expectedAnswer: current.answer,
      outcome: "idk",
      confidence: "GUESS"
    });

    if (isExamSession) {
      setAnswerDraft("");
      setConfidence("MEDIUM");
      if (index + 1 >= items.length) {
        finish();
        void submitQuiz();
      } else {
        next();
      }
      return;
    }

    setFeedback({
      outcome: "idk",
      expectedAnswer: current.answer,
      candidateAnswer: idkAnswer,
      expectedDiff: buildExpectedDiff(current.answer, idkAnswer)
    });
  }

  function goNextQuestion() {
    setAnswerDraft("");
    setFeedback(null);
    setConfidence("MEDIUM");
    next();
  }

  useEffect(() => {
    if (!sessionId || !current || Boolean(feedback)) {
      return;
    }

    function onGlobalShortcut(event: KeyboardEvent) {
      if (!event.ctrlKey) return;

      if (event.key === "Enter") {
        event.preventDefault();
        submitCurrentAnswer();
        return;
      }

      if (event.key.toLowerCase() === "i") {
        event.preventDefault();
        submitIdk();
      }
    }

    window.addEventListener("keydown", onGlobalShortcut);
    return () => {
      window.removeEventListener("keydown", onGlobalShortcut);
    };
  }, [current, feedback, sessionId, answerDraft, confidence, isExamSession, loading]);

  if (!sessionId) {
    return (
      <Card className="space-y-4 p-5">
        <div>
          <CardTitle>Configurer le quiz</CardTitle>
          <CardDescription>Selectionnez vos parametres et lancez une session.</CardDescription>
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
          <Button
            variant="secondary"
            onClick={() => startQuiz({ categoryId: histoireCategory?.id, total: 5 })}
            disabled={loading || !histoireCategory}
          >
            5 questions Histoire
          </Button>
          <Button variant="secondary" onClick={() => startQuiz({ total: 20, durationSeconds: 10 * 60 })} disabled={loading}>
            Session 10 minutes
          </Button>
          <Button
            variant="secondary"
            onClick={() => startQuiz({ total: 30, durationSeconds: 15 * 60, dueNow: true, categoryId: null, difficulty: null })}
            disabled={loading}
          >
            <Clock3 className="mr-2 h-4 w-4" />
            Focus 15 min (a revoir)
          </Button>
          <Button variant="secondary" onClick={() => startQuiz({ total: 20, durationSeconds: 10 * 60, mixMode: true })} disabled={loading}>
            Revision mixte 80/20
          </Button>
          <Button variant="secondary" onClick={() => startQuiz({ total: 20, durationSeconds: 10 * 60, examMode: true })} disabled={loading}>
            Mode examen
          </Button>
        </div>

        <Select value={config.categoryId} onChange={(event) => setConfig((state) => ({ ...state, categoryId: event.target.value }))}>
          <option value="">Toutes categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>

        <div className="grid grid-cols-2 gap-2">
          <Select value={config.difficulty} onChange={(event) => setConfig((state) => ({ ...state, difficulty: event.target.value }))}>
            <option value="">Toutes difficultes</option>
            {[1, 2, 3, 4, 5].map((item) => (
              <option key={item} value={item}>
                Niveau {item}
              </option>
            ))}
          </Select>
          <Select value={config.total} onChange={(event) => setConfig((state) => ({ ...state, total: event.target.value }))}>
            {[5, 10, 15, 20].map((item) => (
              <option key={item} value={item}>
                {item} questions
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-2 text-sm text-slate-300 md:grid-cols-2">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={config.mixMode}
              onChange={(event) => setConfig((state) => ({ ...state, mixMode: event.target.checked }))}
            />
            Revision mixte 80/20
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={config.examMode}
              onChange={(event) => setConfig((state) => ({ ...state, examMode: event.target.checked }))}
            />
            Mode examen (sans feedback immediat)
          </label>
        </div>

        <Button className="mt-2 w-full" onClick={() => startQuiz()} disabled={loading}>
          <Play className="mr-2 h-4 w-4" />
          Lancer une session de quiz
        </Button>
      </Card>
    );
  }

  if (showFinal) {
    return (
      <Card className="space-y-4 p-5">
        <CardTitle>Resultat final</CardTitle>
        {isExamSession ? (
          <CardDescription>Mode examen termine. Voici la correction complete de votre session.</CardDescription>
        ) : null}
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
            <p className="text-xs text-slate-400">Reussite</p>
            <p className="text-lg font-semibold">{Math.round(submitted.ratio * 100)}%</p>
          </div>
        </div>
        {isExamSession ? (
          <div className="space-y-2 rounded-xl border border-slate-700 bg-slate-900/50 p-3">
            <p className="text-sm font-medium">Correction detaillee</p>
            <div className="space-y-2">
              {items.map((item, itemIndex) => {
                const detail = details[item.id];
                return (
                  <div key={item.id} className="rounded-lg border border-slate-700 p-2 text-sm">
                    <p className="font-medium">
                      {itemIndex + 1}. {item.title}
                    </p>
                    <p className="text-slate-300">
                      Votre reponse: <span className="font-medium">{detail?.candidateAnswer ?? "Non repondu"}</span>
                    </p>
                    <p className="text-slate-300">
                      Reponse attendue: <span className="font-medium">{item.answer}</span>
                    </p>
                    <p className="text-xs text-slate-400">Evaluation: {detail?.outcome ?? "non evalue"}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
        <Button
          className="w-full"
          onClick={() => {
            reset();
            setSubmitted(null);
            setAnswerDraft("");
            setFeedback(null);
            setConfidence("MEDIUM");
            setTimeLeftSeconds(null);
            setTimeExpired(false);
            setIsExamSession(false);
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
        <CardTitle>Quiz termine</CardTitle>
        <CardDescription>Soumettez les resultats pour enregistrer la session.</CardDescription>
        <Button className="w-full" disabled={loading} onClick={submitQuiz}>
          <Send className="mr-2 h-4 w-4" />
          Soumettre
        </Button>
      </Card>
    );
  }

  const outcomeClasses =
    feedback?.outcome === "correct"
      ? "border-green-500/50 bg-green-500/10 text-green-200"
      : feedback?.outcome === "almost"
        ? "border-amber-500/50 bg-amber-500/10 text-amber-200"
        : "border-red-500/50 bg-red-500/10 text-red-200";

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <Badge>
          Question {index + 1}/{items.length}
        </Badge>
        <div className="flex items-center gap-2">
          {isExamSession ? <Badge>Mode examen</Badge> : null}
          <Badge>Score actuel: {ratio}%</Badge>
          {timeLeftSeconds !== null ? (
            <Badge className="inline-flex items-center gap-1">
              <Clock3 className="h-3 w-3" />
              {formatTimeLeft(timeLeftSeconds)}
            </Badge>
          ) : null}
        </div>
      </div>

      <CardTitle>{current.title}</CardTitle>
      {current.content && current.content.trim() !== current.title.trim() ? <CardDescription>{current.content}</CardDescription> : null}

      <form className="space-y-3" onSubmit={validateCurrentAnswer}>
        <Input
          value={answerDraft}
          onChange={(event) => setAnswerDraft(event.target.value)}
          placeholder="Ecrivez votre reponse"
          disabled={Boolean(feedback)}
          required
        />
        <Select value={confidence} onChange={(event) => setConfidence(event.target.value as AnswerConfidence)} disabled={Boolean(feedback)}>
          {confidenceOptions.map((option) => (
            <option key={option.value} value={option.value}>
              Confiance: {option.label}
            </option>
          ))}
        </Select>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="w-full md:w-auto" disabled={loading || Boolean(feedback)}>
            Verifier ma reponse
          </Button>
          <Button type="button" variant="secondary" className="w-full md:w-auto" disabled={loading || Boolean(feedback)} onClick={submitIdk}>
            <HelpCircle className="mr-2 h-4 w-4" />
            Je ne sais pas
          </Button>
        </div>
        <p className="text-xs text-slate-400">
          Raccourcis: Ctrl+Entree pour valider, Ctrl+I pour "Je ne sais pas".
          {isExamSession ? " En mode examen, la correction apparait seulement a la fin." : ""}
        </p>
      </form>

      {feedback ? (
        <div className={`rounded-xl border p-4 ${outcomeClasses}`}>
          <div className="flex items-start gap-3">
            {feedback.outcome === "correct" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5" />
            ) : feedback.outcome === "almost" ? (
              <AlertTriangle className="mt-0.5 h-5 w-5" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5" />
            )}
            <div>
              <p className="font-medium">
                {feedback.outcome === "correct"
                  ? "Bonne reponse"
                  : feedback.outcome === "almost"
                    ? "Reponse presque correcte"
                    : feedback.outcome === "idk"
                      ? "Pas de reponse donnee"
                      : "Reponse incorrecte"}
              </p>
              {feedback.outcome === "almost" ? (
                <p className="mt-1 text-sm">Votre reponse est tres proche, elle est comptee comme correcte pour le score.</p>
              ) : null}
              {feedback.outcome !== "correct" ? (
                <p className="mt-1 text-sm">
                  Reponse exacte:{" "}
                  <span className="font-medium">
                    {feedback.expectedDiff.map((token, tokenIndex) => (
                      <span
                        key={`${token.token}-${tokenIndex}`}
                        className={token.different && feedback.outcome === "almost" ? "rounded bg-amber-300/25 px-1" : ""}
                      >
                        {token.token}
                        {" "}
                      </span>
                    ))}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {feedback ? (
        <Button onClick={goNextQuestion} className="w-full md:w-auto">
          {index + 1 >= items.length ? "Terminer le quiz" : "Question suivante"}
        </Button>
      ) : null}
    </Card>
  );
}
