"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Edit3, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

type Category = {
  id: string;
  name: string;
  color?: string;
};

type KnowledgeItem = {
  id: string;
  title: string;
  answer: string;
  content: string;
  difficulty: number | null;
  createdAt: string;
  categoryId: string | null;
  category: Category | null;
};

type Payload = {
  total: number;
  page: number;
  pageSize: number;
  items: KnowledgeItem[];
};

type KnowledgeListProps = {
  categories: Category[];
  isAdmin: boolean;
  showDetailsByDefault: boolean;
};

type EditState = {
  id: string;
  title: string;
  answer: string;
  categoryId: string;
  difficulty: string;
};

const sortOptions = [
  { label: "Plus recentes", value: "createdAt:desc" },
  { label: "Plus anciennes", value: "createdAt:asc" },
  { label: "Difficulte croissante", value: "difficulty:asc" },
  { label: "Difficulte decroissante", value: "difficulty:desc" }
];

function hexToRgba(hexColor: string, alpha: number) {
  const normalized = hexColor.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return `rgba(100,116,139,${alpha})`;
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function KnowledgeList({ categories, isAdmin, showDetailsByDefault }: KnowledgeListProps) {
  const pushToast = useUiStore((state) => state.pushToast);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [sort, setSort] = useState(sortOptions[0].value);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [payload, setPayload] = useState<Payload>({ total: 0, page: 1, pageSize: 12, items: [] });
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<EditState | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const debouncedSearch = useDebouncedValue(search, 300);
  const [sortBy, sortOrder] = sort.split(":");

  async function loadData() {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "12",
      sortBy,
      sortOrder
    });
    if (debouncedSearch) params.set("q", debouncedSearch);
    if (categoryId) params.set("categoryId", categoryId);
    if (difficulty) params.set("difficulty", difficulty);

    try {
      const data = await fetchJson<Payload>(`/api/knowledge?${params.toString()}`);
      setPayload(data);
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur de chargement", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, debouncedSearch, difficulty, page, sortBy, sortOrder]);

  const pages = useMemo(() => Math.max(1, Math.ceil(payload.total / payload.pageSize)), [payload.pageSize, payload.total]);

  async function submitEdit() {
    if (!editing) return;
    setSaving(true);
    try {
      await fetchJson(`/api/knowledge/${editing.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: editing.title,
          content: editing.title,
          answer: editing.answer,
          categoryId: editing.categoryId || null,
          difficulty: editing.difficulty ? Number(editing.difficulty) : null
        })
      });
      pushToast({ message: "Question modifiee", type: "success" });
      setEditing(null);
      await loadData();
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur de mise a jour", type: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    setSaving(true);
    try {
      await fetchJson(`/api/knowledge/${deleteId}`, { method: "DELETE" });
      pushToast({ message: "Question supprimee", type: "success" });
      setDeleteId(null);
      await loadData();
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur de suppression", type: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-4 lg:p-5">
        <div className="grid gap-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              className="pl-11"
              placeholder="Rechercher une question..."
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
            />
          </div>
          <Select
            value={categoryId}
            onChange={(event) => {
              setPage(1);
              setCategoryId(event.target.value);
            }}
          >
            <option value="">Toutes les categories</option>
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
            <option value="">Tous les niveaux</option>
            {[1, 2, 3, 4, 5].map((item) => (
              <option key={item} value={item}>
                Niveau {item}
              </option>
            ))}
          </Select>
          <Select value={sort} onChange={(event) => setSort(event.target.value)}>
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card className="space-y-3 p-4 lg:p-5">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-slate-400">Legende des categories</p>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <span
              key={category.id}
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs text-slate-200"
              style={{
                borderColor: category.color ?? "#334155",
                backgroundColor: hexToRgba(category.color ?? "#334155", 0.25)
              }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: category.color ?? "#334155", boxShadow: `0 0 0 2px ${hexToRgba(category.color ?? "#334155", 0.35)}` }}
              />
              {category.name}
            </span>
          ))}
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-72 w-full" />
          ))}
        </div>
      ) : payload.items.length === 0 ? (
        <Card className="p-8 text-center">
          <CardTitle className="text-lg">Aucune question trouvee</CardTitle>
          <CardDescription className="mt-2">
            Essayez d'ajuster vos filtres ou ajoutez une nouvelle question.
          </CardDescription>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {payload.items.map((item, index) => {
            const color = item.category?.color ?? "#334155";
            const isFlipped = Boolean(flipped[item.id]);
            const cardBackground = `linear-gradient(180deg, ${hexToRgba(color, 0.18)} 0%, rgba(2, 6, 23, 0.75) 60%)`;

            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                className="relative rounded-xl"
              >
                <div className="absolute left-4 right-4 top-0 h-1 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 14px ${hexToRgba(color, 0.75)}` }} />
                <div className="relative h-72 [perspective:1200px]">
                  <motion.div
                    animate={{ rotateY: isFlipped ? 180 : 0 }}
                    transition={{ duration: 0.45 }}
                    className="relative h-full rounded-xl [transform-style:preserve-3d]"
                  >
                    <Card
                      className="absolute inset-0 flex h-full flex-col justify-between border-slate-700 p-4 [backface-visibility:hidden]"
                      style={{ background: cardBackground }}
                    >
                      <div className="space-y-3">
                        <CardTitle className="line-clamp-5 text-base leading-relaxed">{item.title}</CardTitle>
                        {showDetailsByDefault ? (
                          <div className="flex flex-wrap gap-2">
                            <Badge>{item.category?.name ?? "Sans categorie"}</Badge>
                            <Badge>{item.difficulty ? `Niveau ${item.difficulty}` : "Niveau non defini"}</Badge>
                            <Badge>{format(new Date(item.createdAt), "dd/MM/yyyy")}</Badge>
                          </div>
                        ) : null}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Button
                            className="flex-1"
                            variant="secondary"
                            onClick={() =>
                              setFlipped((current) => ({
                                ...current,
                                [item.id]: !current[item.id]
                              }))
                            }
                          >
                            Voir la reponse
                          </Button>
                          {isAdmin ? (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  setEditing({
                                    id: item.id,
                                    title: item.title,
                                    answer: item.answer,
                                    categoryId: item.categoryId ?? "",
                                    difficulty: item.difficulty ? String(item.difficulty) : ""
                                  })
                                }
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => setDeleteId(item.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </Card>

                    <Card className="absolute inset-0 flex h-full flex-col justify-between p-4 [transform:rotateY(180deg)] [backface-visibility:hidden]">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-slate-400">Reponse</p>
                        <CardDescription className="mt-3 line-clamp-[10] text-base leading-relaxed text-slate-100">
                          {item.answer}
                        </CardDescription>
                      </div>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          setFlipped((current) => ({
                            ...current,
                            [item.id]: false
                          }))
                        }
                      >
                        Revenir a la question
                      </Button>
                    </Card>
                  </motion.div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between">
        <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
          Precedent
        </Button>
        <p className="text-xs text-slate-400">
          Page {page} / {pages}
        </p>
        <Button variant="secondary" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>
          Suivant
        </Button>
      </div>

      {editing ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <Card className="w-full max-w-xl space-y-4 p-5">
            <CardTitle>Modifier la question</CardTitle>
            <div className="space-y-2">
              <label className="text-xs text-slate-400">Question</label>
              <Textarea
                value={editing.title}
                onChange={(event) => setEditing((current) => (current ? { ...current, title: event.target.value } : null))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-slate-400">Reponse</label>
              <Textarea
                value={editing.answer}
                onChange={(event) => setEditing((current) => (current ? { ...current, answer: event.target.value } : null))}
              />
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              <Select
                value={editing.categoryId}
                onChange={(event) =>
                  setEditing((current) => (current ? { ...current, categoryId: event.target.value } : null))
                }
              >
                <option value="">Sans categorie</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <Select
                value={editing.difficulty}
                onChange={(event) =>
                  setEditing((current) => (current ? { ...current, difficulty: event.target.value } : null))
                }
              >
                <option value="">Niveau non defini</option>
                {[1, 2, 3, 4, 5].map((level) => (
                  <option key={level} value={level}>
                    Niveau {level}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Annuler
              </Button>
              <Button disabled={saving} onClick={submitEdit}>
                Enregistrer
              </Button>
            </div>
          </Card>
        </div>
      ) : null}

      {deleteId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <Card className="w-full max-w-md space-y-4 p-5">
            <CardTitle>Supprimer cette question ?</CardTitle>
            <CardDescription>Cette action est definitive.</CardDescription>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setDeleteId(null)}>
                Annuler
              </Button>
              <Button variant="danger" disabled={saving} onClick={confirmDelete}>
                Supprimer
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
