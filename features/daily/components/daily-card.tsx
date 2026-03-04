"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, HelpCircle, Loader2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { AnswerConfidence } from "@/domain/services/review-grade";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

type DailyItem = {
  id: string;
  title: string;
  content: string;
  category: { name: string } | null;
};

type DailyCardProps = {
  item: DailyItem;
};

type DailyResponse = {
  isCorrect: boolean;
  expectedAnswer: string;
  explanation: string | null;
  outcome: "correct" | "almost" | "incorrect" | "idk";
  confidence: AnswerConfidence;
  locked: boolean;
  alreadyAnswered: boolean;
};

const confidenceOptions: Array<{ value: AnswerConfidence; label: string }> = [
  { value: "SURE", label: "Sur" },
  { value: "MEDIUM", label: "Moyen" },
  { value: "GUESS", label: "Au hasard" }
];

export function DailyCard({ item }: DailyCardProps) {
  const pushToast = useUiStore((state) => state.pushToast);
  const [answer, setAnswer] = useState("");
  const [confidence, setConfidence] = useState<AnswerConfidence>("MEDIUM");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DailyResponse | null>(null);
  const locked = Boolean(result?.locked);

  async function submitAnswer(input: { answer: string; idk?: boolean }) {
    setLoading(true);
    try {
      const payload = await fetchJson<DailyResponse>("/api/daily/answer", {
        method: "POST",
        body: JSON.stringify({
          knowledgeId: item.id,
          answer: input.answer,
          confidence: input.idk ? "GUESS" : confidence,
          idk: Boolean(input.idk)
        })
      });
      setResult(payload);
      pushToast({
        message: payload.alreadyAnswered
          ? "Question deja repondue aujourd'hui"
          : payload.isCorrect
            ? payload.outcome === "almost"
              ? "Reponse presque correcte enregistree"
              : "Bonne reponse, progression mise a jour"
            : "Reponse enregistree",
        type: payload.alreadyAnswered ? "info" : payload.isCorrect ? "success" : "info"
      });
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!answer.trim()) {
      pushToast({ message: "Veuillez saisir une reponse", type: "error" });
      return;
    }

    await submitAnswer({ answer });
  }

  async function submitIdk() {
    await submitAnswer({ answer: "Je ne sais pas", idk: true });
  }

  useEffect(() => {
    function onGlobalShortcut(event: KeyboardEvent) {
      if (!event.ctrlKey || loading || locked) return;

      if (event.key === "Enter") {
        if (!answer.trim()) return;
        event.preventDefault();
        void submitAnswer({ answer });
        return;
      }

      if (event.key.toLowerCase() === "i") {
        event.preventDefault();
        void submitIdk();
      }
    }

    window.addEventListener("keydown", onGlobalShortcut);
    return () => {
      window.removeEventListener("keydown", onGlobalShortcut);
    };
  }, [answer, loading, locked]);

  return (
    <Card className="space-y-4 p-6">
      <div className="flex flex-wrap gap-2">
        <Badge>{item.category?.name ?? "Sans categorie"}</Badge>
      </div>
      <CardTitle>{item.title}</CardTitle>
      {item.content && item.content !== item.title ? <CardDescription>{item.content}</CardDescription> : null}

      <form className="space-y-3" onSubmit={onSubmit}>
        <Input
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Saisissez votre reponse"
          disabled={loading || locked}
          required
        />

        <Select value={confidence} onChange={(event) => setConfidence(event.target.value as AnswerConfidence)} disabled={loading || locked}>
          {confidenceOptions.map((option) => (
            <option key={option.value} value={option.value}>
              Confiance: {option.label}
            </option>
          ))}
        </Select>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={loading || locked} className="w-full md:w-auto">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Validation...
              </>
            ) : locked ? (
              "Question deja repondue"
            ) : (
              "Valider ma reponse"
            )}
          </Button>
          <Button type="button" variant="secondary" disabled={loading || locked} className="w-full md:w-auto" onClick={submitIdk}>
            <HelpCircle className="mr-2 h-4 w-4" />
            Je ne sais pas
          </Button>
        </div>
        <p className="text-xs text-slate-400">Raccourcis: Ctrl+Entree pour valider, Ctrl+I pour "Je ne sais pas".</p>
      </form>

      {result ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-xl border p-4 ${
            result.isCorrect ? "border-green-500/50 bg-green-500/10 text-green-200" : "border-red-500/50 bg-red-500/10 text-red-200"
          }`}
        >
          <div className="flex items-start gap-3">
            {result.isCorrect ? <CheckCircle2 className="mt-0.5 h-5 w-5" /> : <XCircle className="mt-0.5 h-5 w-5" />}
            <div>
              <p className="font-medium">
                {result.outcome === "almost"
                  ? "Reponse presque correcte"
                  : result.outcome === "idk"
                    ? "Pas de reponse donnee"
                    : result.isCorrect
                      ? "Bonne reponse"
                      : "Reponse incorrecte"}
              </p>
              {!result.isCorrect ? (
                <p className="mt-1 text-sm">
                  Reponse attendue: <span className="font-medium">{result.expectedAnswer}</span>
                </p>
              ) : (
                <p className="mt-1 text-sm">Votre progression de revision a ete mise a jour.</p>
              )}
              {result.explanation ? (
                <p className="mt-2 text-sm">
                  Explication: <span className="font-medium">{result.explanation}</span>
                </p>
              ) : null}
            </div>
          </div>
        </motion.div>
      ) : null}
    </Card>
  );
}
