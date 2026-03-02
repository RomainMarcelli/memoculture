"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Loader2 } from "lucide-react";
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
  const [form, setForm] = useState({
    title: "",
    content: "",
    answer: "",
    categoryId: categories[0]?.id ?? "",
    subCategory: "",
    difficulty: 3,
    dateReference: "",
    tagsText: ""
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      title: form.title,
      content: form.content,
      answer: form.answer,
      categoryId: form.categoryId,
      subCategory: form.subCategory,
      difficulty: form.difficulty,
      dateReference: form.dateReference,
      tags: form.tagsText
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    };

    const parsed = knowledgeSchema.safeParse(payload);
    if (!parsed.success) {
      pushToast({ message: "Vérifie les champs obligatoires", type: "error" });
      return;
    }

    setLoading(true);
    try {
      await fetchJson("/api/knowledge", {
        method: "POST",
        body: JSON.stringify(parsed.data)
      });
      pushToast({ message: "Connaissance ajoutée", type: "success" });
      router.push("/knowledge");
      router.refresh();
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.form initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4" onSubmit={onSubmit}>
      <Card className="space-y-4 p-5">
        <div>
          <CardTitle>Nouvelle information</CardTitle>
          <CardDescription>Ajoutez une question/réponse avec métadonnées pour la révision intelligente.</CardDescription>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-slate-400">Question</label>
          <Input value={form.title} onChange={(event) => update("title", event.target.value)} required />
        </div>
        <div className="space-y-2">
          <label className="text-xs text-slate-400">Contexte / contenu</label>
          <Textarea value={form.content} onChange={(event) => update("content", event.target.value)} required />
        </div>
        <div className="space-y-2">
          <label className="text-xs text-slate-400">Réponse</label>
          <Textarea value={form.answer} onChange={(event) => update("answer", event.target.value)} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <label className="text-xs text-slate-400">Catégorie</label>
            <Select value={form.categoryId} onChange={(event) => update("categoryId", event.target.value)} required>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-xs text-slate-400">Difficulté</label>
            <Select
              value={String(form.difficulty)}
              onChange={(event) => update("difficulty", Number(event.target.value))}
              required
            >
              {[1, 2, 3, 4, 5].map((difficulty) => (
                <option key={difficulty} value={difficulty}>
                  Niveau {difficulty}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-slate-400">Sous-catégorie</label>
          <Input value={form.subCategory} onChange={(event) => update("subCategory", event.target.value)} />
        </div>

        <div className="space-y-2">
          <label className="text-xs text-slate-400">Date associée</label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              type="date"
              className="pl-10"
              value={form.dateReference}
              onChange={(event) => update("dateReference", event.target.value)}
            />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-xs text-slate-400">Tags (séparés par virgule)</label>
          <Input value={form.tagsText} onChange={(event) => update("tagsText", event.target.value)} />
        </div>

        <Button className="w-full" type="submit" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Enregistrement...
            </>
          ) : (
            "Ajouter"
          )}
        </Button>
      </Card>
    </motion.form>
  );
}
