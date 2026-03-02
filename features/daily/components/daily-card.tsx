"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCw } from "lucide-react";
import { LottieSuccess } from "@/components/lottie-success";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

type DailyItem = {
  id: string;
  title: string;
  content: string;
  answer: string;
  category: { name: string };
  difficulty: number;
};

type DailyCardProps = {
  item: DailyItem;
};

export function DailyCard({ item }: DailyCardProps) {
  const pushToast = useUiStore((state) => state.pushToast);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function grade(gradeValue: 0 | 1 | 2) {
    setLoading(true);
    setDone(true); // Optimistic update: feedback immédiat sans attendre la réponse serveur.
    try {
      await fetchJson("/api/daily/answer", {
        method: "POST",
        body: JSON.stringify({
          knowledgeId: item.id,
          grade: gradeValue
        })
      });
      pushToast({ message: "Progression mise à jour", type: "success" });
    } catch (error) {
      setDone(false);
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap gap-2">
        <Badge>{item.category.name}</Badge>
        <Badge>Niveau {item.difficulty}</Badge>
      </div>
      <CardTitle>{item.title}</CardTitle>
      <CardDescription>{item.content}</CardDescription>

      <AnimatePresence>
        {revealed ? (
          <motion.div
            key="answer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-xl border border-slate-700 bg-slate-900/80 p-4"
          >
            <p className="text-sm text-slate-200">{item.answer}</p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {!revealed ? (
        <Button className="w-full" variant="secondary" onClick={() => setRevealed(true)}>
          Révéler la réponse
        </Button>
      ) : null}

      {revealed && !done ? (
        <div className="grid grid-cols-3 gap-2">
          <Button disabled={loading} variant="danger" onClick={() => grade(0)}>
            ❌ Mauvaise
          </Button>
          <Button disabled={loading} variant="secondary" onClick={() => grade(1)}>
            ⚠️ Moyenne
          </Button>
          <Button disabled={loading} variant="accent" onClick={() => grade(2)}>
            ✅ Bonne
          </Button>
        </div>
      ) : null}

      {done ? (
        <div className="space-y-3 rounded-xl border border-green-500/40 bg-green-500/10 p-4 text-green-200">
          <LottieSuccess className="mx-auto h-24 w-24" />
          <p className="text-center text-sm">Révision validée. Revenez demain pour la prochaine Daily Question.</p>
        </div>
      ) : null}

      <Button variant="ghost" className="w-full" onClick={() => window.location.reload()}>
        <RotateCw className="mr-2 h-4 w-4" />
        Recharger une question
      </Button>
    </Card>
  );
}
