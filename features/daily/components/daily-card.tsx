"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
};

export function DailyCard({ item }: DailyCardProps) {
  const pushToast = useUiStore((state) => state.pushToast);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DailyResponse | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!answer.trim()) {
      pushToast({ message: "Veuillez saisir une reponse", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const payload = await fetchJson<DailyResponse>("/api/daily/answer", {
        method: "POST",
        body: JSON.stringify({
          knowledgeId: item.id,
          answer
        })
      });
      setResult(payload);
      pushToast({
        message: payload.isCorrect ? "Bonne reponse, progression mise a jour" : "Reponse enregistree",
        type: payload.isCorrect ? "success" : "info"
      });
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-4 p-6">
      <div className="flex flex-wrap gap-2">
        <Badge>{item.category?.name ?? "Sans categorie"}</Badge>
      </div>
      <CardTitle>{item.title}</CardTitle>
      <CardDescription>{item.content}</CardDescription>

      <form className="space-y-3" onSubmit={onSubmit}>
        <Input
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Saisissez votre reponse"
          required
        />
        <Button type="submit" disabled={loading} className="w-full md:w-auto">
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Validation...
            </>
          ) : (
            "Valider ma reponse"
          )}
        </Button>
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
              <p className="font-medium">{result.isCorrect ? "Bonne reponse" : "Reponse incorrecte"}</p>
              {!result.isCorrect ? (
                <p className="mt-1 text-sm">
                  Reponse attendue: <span className="font-medium">{result.expectedAnswer}</span>
                </p>
              ) : (
                <p className="mt-1 text-sm">Votre progression de revision a ete mise a jour.</p>
              )}
            </div>
          </div>
        </motion.div>
      ) : null}
    </Card>
  );
}
