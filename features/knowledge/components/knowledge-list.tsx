"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

type Category = {
  id: string;
  name: string;
};

type KnowledgeItem = {
  id: string;
  title: string;
  content: string;
  answer: string;
  difficulty: number;
  dateReference: string | null;
  successRate: number;
  createdAt: string;
  tags: string[];
  category: Category;
};

type Payload = {
  total: number;
  page: number;
  pageSize: number;
  items: KnowledgeItem[];
};

type KnowledgeListProps = {
  categories: Category[];
};

export function KnowledgeList({ categories }: KnowledgeListProps) {
  const { knowledgeView, setKnowledgeView, pushToast } = useUiStore();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [payload, setPayload] = useState<Payload>({ total: 0, page: 1, pageSize: 10, items: [] });

  const debouncedSearch = useDebouncedValue(search, 320);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "10",
      sortBy,
      sortOrder: "desc",
      view: knowledgeView
    });
    if (debouncedSearch) params.set("q", debouncedSearch);
    if (categoryId) params.set("categoryId", categoryId);
    if (difficulty) params.set("difficulty", difficulty);

    fetchJson<Payload>(`/api/knowledge?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setPayload(data);
      })
      .catch((error) => {
        pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, categoryId, difficulty, sortBy, page, knowledgeView, pushToast]);

  const pages = useMemo(() => Math.max(1, Math.ceil(payload.total / payload.pageSize)), [payload]);

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            className="pl-10"
            placeholder="Rechercher..."
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select
            value={categoryId}
            onChange={(event) => {
              setPage(1);
              setCategoryId(event.target.value);
            }}
          >
            <option value="">Toutes catégories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <Select
            value={difficulty}
            onChange={(event) => {
              setPage(1);
              setDifficulty(event.target.value);
            }}
          >
            <option value="">Toutes difficultés</option>
            {[1, 2, 3, 4, 5].map((item) => (
              <option key={item} value={item}>
                Niveau {item}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="createdAt">Tri: Création</option>
            <option value="difficulty">Tri: Difficulté</option>
            <option value="successRate">Tri: Réussite</option>
            <option value="dateReference">Tri: Date</option>
          </Select>
          <div className="flex rounded-xl border border-slate-700 bg-slate-900/80 p-1">
            <button
              className={`flex-1 rounded-lg px-3 py-2 text-xs ${knowledgeView === "card" ? "bg-primary text-white" : "text-slate-300"}`}
              onClick={() => setKnowledgeView("card")}
              type="button"
            >
              Cartes
            </button>
            <button
              className={`flex-1 rounded-lg px-3 py-2 text-xs ${knowledgeView === "list" ? "bg-primary text-white" : "text-slate-300"}`}
              onClick={() => setKnowledgeView("list")}
              type="button"
            >
              Liste
            </button>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {payload.items.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
            >
              <Card className={knowledgeView === "list" ? "p-3" : "p-4"}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <CardTitle className="text-sm">{item.title}</CardTitle>
                  <Badge>{Math.round(item.successRate * 100)}%</Badge>
                </div>
                <CardDescription className="line-clamp-2">{item.content}</CardDescription>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <Badge>{item.category.name}</Badge>
                  <Badge>Niv. {item.difficulty}</Badge>
                  {item.dateReference ? <Badge>{format(item.dateReference, "dd MMM yyyy", { locale: fr })}</Badge> : null}
                  {item.tags.slice(0, 3).map((tag) => (
                    <Badge key={tag}>#{tag}</Badge>
                  ))}
                </div>
              </Card>
            </motion.div>
          ))}
          {payload.items.length === 0 ? (
            <Card className="p-5">
              <CardDescription>Aucune connaissance ne correspond à vos filtres.</CardDescription>
            </Card>
          ) : null}
        </div>
      )}

      <div className="flex items-center justify-between">
        <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
          Précédent
        </Button>
        <p className="text-xs text-slate-400">
          Page {page} / {pages}
        </p>
        <Button variant="secondary" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>
          Suivant
        </Button>
      </div>
    </div>
  );
}
