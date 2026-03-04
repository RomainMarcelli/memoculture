"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { knowledgeSchema } from "@/features/knowledge/schemas";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

type CategoryOption = {
  id: string;
  name: string;
};

type KnowledgeFormProps = {
  categories: CategoryOption[];
};

export function KnowledgeForm({ categories }: KnowledgeFormProps) {
  const router = useRouter();
  const pushToast = useUiStore((state) => state.pushToast);
  const [loading, setLoading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showExplanationInput, setShowExplanationInput] = useState(false);
  const [form, setForm] = useState({
    question: "",
    answer: "",
    explanation: "",
    categoryId: "",
    difficulty: "",
    subCategory: "",
    tagsText: ""
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit() {
    const payload = {
      title: form.question.trim(),
      content: form.explanation.trim() || undefined,
      answer: form.answer.trim(),
      categoryId: form.categoryId || undefined,
      difficulty: form.difficulty ? Number(form.difficulty) : undefined,
      subCategory: form.subCategory || undefined,
      tags: form.tagsText
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    };

    const parsed = knowledgeSchema.safeParse(payload);
    if (!parsed.success) {
      pushToast({ message: "Question et reponse obligatoires", type: "error" });
      return;
    }

    setLoading(true);
    try {
      await fetchJson("/api/knowledge", {
        method: "POST",
        body: JSON.stringify(parsed.data)
      });
      pushToast({ message: "Question enregistree", type: "success" });
      router.push("/knowledge");
      router.refresh();
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submit();
  }

  async function onCtrlEnter(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      if (!loading) await submit();
    }
  }

  return (
    <motion.form initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4" onSubmit={onSubmit}>
      <Card className="space-y-4 p-6">
        <div>
          <CardTitle>Nouvelle question</CardTitle>
          <CardDescription>Format rapide: question + reponse. Ctrl+Entree pour sauvegarder.</CardDescription>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-slate-400">Question *</label>
          <Textarea
            autoFocus
            value={form.question}
            onChange={(event) => update("question", event.target.value)}
            onKeyDown={onCtrlEnter}
            placeholder="En quelle annee l'ecole est devenue obligatoire ?"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs text-slate-400">Reponse *</label>
          <Textarea
            value={form.answer}
            onChange={(event) => update("answer", event.target.value)}
            onKeyDown={onCtrlEnter}
            placeholder="En 1882 par la loi Ferry."
            required
          />
        </div>

        <button
          type="button"
          className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-3 text-sm text-slate-200"
          onClick={() => setShowExplanationInput((current) => !current)}
        >
          Explication (optionnel)
          <ChevronDown className={`h-4 w-4 transition ${showExplanationInput ? "rotate-180" : ""}`} />
        </button>

        {showExplanationInput ? (
          <div className="space-y-2">
            <label className="text-xs text-slate-400">Explication de la reponse</label>
            <Textarea
              value={form.explanation}
              onChange={(event) => update("explanation", event.target.value)}
              onKeyDown={onCtrlEnter}
              placeholder="Cette explication sera affichee apres la reponse."
            />
          </div>
        ) : null}

        <div className="space-y-2">
          <label className="text-xs text-slate-400">Categorie (optionnel)</label>
          <Select value={form.categoryId} onChange={(event) => update("categoryId", event.target.value)}>
            <option value="">Sans categorie</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>

        <button
          type="button"
          className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-3 text-sm text-slate-200"
          onClick={() => setShowAdvanced((current) => !current)}
        >
          Options avancees
          <ChevronDown className={`h-4 w-4 transition ${showAdvanced ? "rotate-180" : ""}`} />
        </button>

        {showAdvanced ? (
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs text-slate-400">Niveau</label>
              <Select value={form.difficulty} onChange={(event) => update("difficulty", event.target.value)}>
                <option value="">Non defini</option>
                {[1, 2, 3, 4, 5].map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    Niveau {difficulty}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-slate-400">Sous-categorie</label>
              <Input value={form.subCategory} onChange={(event) => update("subCategory", event.target.value)} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-xs text-slate-400">Tags (separes par virgule)</label>
              <Input value={form.tagsText} onChange={(event) => update("tagsText", event.target.value)} />
            </div>
          </div>
        ) : null}

        <Button className="w-full md:w-auto" type="submit" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Enregistrement...
            </>
          ) : (
            "Enregistrer la question"
          )}
        </Button>
      </Card>
    </motion.form>
  );
}
