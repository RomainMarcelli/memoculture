"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ExternalLink, Eye, EyeOff, Save, Shuffle, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

type Category = {
  id: string;
  name: string;
};

type ExternalQuestion = {
  externalId: string;
  question: string;
  answer: string;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  sourceLanguage: "fr" | "en";
};

type ExploreBoardProps = {
  categories: Category[];
};

export function ExploreBoard({ categories }: ExploreBoardProps) {
  const pushToast = useUiStore((state) => state.pushToast);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState<"" | "easy" | "medium" | "hard">("");
  const [amount, setAmount] = useState("8");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [items, setItems] = useState<ExternalQuestion[]>([]);

  const hasItems = items.length > 0;
  const difficultyLabel = useMemo(
    () => ({
      easy: "Facile",
      medium: "Moyenne",
      hard: "Difficile"
    }),
    []
  );

  async function loadQuestions() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ amount });
      if (category) params.set("category", category);
      if (difficulty) params.set("difficulty", difficulty);

      const payload = await fetchJson<{ items: ExternalQuestion[] }>(`/api/explore/questions?${params.toString()}`);
      setItems(payload.items);
      setRevealed({});
      if (payload.items.length === 0) {
        pushToast({ message: "Aucune question externe disponible", type: "info" });
      }
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur API", type: "error" });
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  async function saveQuestion(item: ExternalQuestion) {
    try {
      await fetchJson("/api/explore/save", {
        method: "POST",
        body: JSON.stringify({
          question: item.question,
          answer: item.answer,
          category: item.category,
          difficulty: item.difficulty
        })
      });
      setItems((current) => current.filter((entry) => entry.externalId !== item.externalId));
      pushToast({ message: "Question enregistree dans votre application", type: "success" });
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur de sauvegarde", type: "error" });
    }
  }

  function ignoreQuestion(externalId: string) {
    setItems((current) => current.filter((item) => item.externalId !== externalId));
  }

  function buildGoogleLink(item: ExternalQuestion) {
    return `https://www.google.com/search?q=${encodeURIComponent(item.question)}`;
  }

  return (
    <section className="space-y-4">
      <Card className="space-y-3 p-5">
        <div className="grid gap-2 lg:grid-cols-[1fr_170px_140px_auto]">
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Toutes les categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </Select>
          <Select value={difficulty} onChange={(event) => setDifficulty(event.target.value as typeof difficulty)}>
            <option value="">Toutes les difficultes</option>
            <option value="easy">Facile</option>
            <option value="medium">Moyenne</option>
            <option value="hard">Difficile</option>
          </Select>
          <Select value={amount} onChange={(event) => setAmount(event.target.value)}>
            {[5, 8, 10, 15].map((count) => (
              <option key={count} value={count}>
                {count} questions
              </option>
            ))}
          </Select>
          <Button onClick={loadQuestions} disabled={loading}>
            <Shuffle className="mr-2 h-4 w-4" />
            Charger
          </Button>
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {Array.from({ length: Number(amount) }).map((_, index) => (
            <Skeleton key={index} className="h-56 w-full" />
          ))}
        </div>
      ) : !hasItems ? (
        <Card className="p-7 text-center">
          <CardTitle className="text-base">Aucune question chargee</CardTitle>
          <CardDescription className="mt-1">Cliquez sur "Charger" pour explorer de nouvelles questions.</CardDescription>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {items.map((item, index) => (
            <motion.div
              key={item.externalId}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
            >
              <Card className="h-full space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{item.category}</Badge>
                  <Badge>{difficultyLabel[item.difficulty]}</Badge>
                  {item.sourceLanguage === "en" ? <Badge>Traduction automatique</Badge> : null}
                </div>
                <CardTitle className="text-sm leading-relaxed">{item.question}</CardTitle>
                {revealed[item.externalId] ? (
                  <CardDescription className="rounded-xl border border-slate-700 bg-slate-950/60 p-3 text-slate-100">
                    {item.answer}
                  </CardDescription>
                ) : null}
                <div className="grid grid-cols-4 gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setRevealed((current) => ({
                        ...current,
                        [item.externalId]: !current[item.externalId]
                      }))
                    }
                  >
                    {revealed[item.externalId] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  <Button variant="accent" size="sm" onClick={() => saveQuestion(item)}>
                    <Save className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => ignoreQuestion(item.externalId)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <a
                    href={buildGoogleLink(item)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/60 text-slate-300 transition hover:bg-slate-800 hover:text-slate-100"
                    title="Verifier sur Internet"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
                <a
                  href={buildGoogleLink(item)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-xs text-slate-400 transition hover:text-slate-200"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Verifier sur Internet
                </a>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}
