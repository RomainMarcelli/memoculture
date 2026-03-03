"use client";

import { useEffect, useState } from "react";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";
import { DailyCard } from "@/features/daily/components/daily-card";

type DailyItem = {
  id: string;
  title: string;
  content: string;
  category: { name: string } | null;
};

type DailyResponse = {
  item: (DailyItem & { answer: string }) | null;
};

export function DailyWorkspace() {
  const pushToast = useUiStore((state) => state.pushToast);
  const [loading, setLoading] = useState(true);
  const [item, setItem] = useState<DailyItem | null>(null);

  useEffect(() => {
    let active = true;
    fetchJson<DailyResponse>("/api/daily")
      .then((response) => {
        if (!active) return;
        if (!response.item) {
          setItem(null);
          return;
        }
        setItem({
          id: response.item.id,
          title: response.item.title,
          content: response.item.content,
          category: response.item.category ? { name: response.item.category.name } : null
        });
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
  }, [pushToast]);

  if (loading) {
    return <Skeleton className="h-72 w-full" />;
  }

  if (!item) {
    return (
      <Card className="p-6">
        <CardTitle>Aucune question disponible</CardTitle>
        <CardDescription className="mt-1">Ajoutez d'abord des questions pour activer le mode quotidien.</CardDescription>
      </Card>
    );
  }

  return <DailyCard item={item} />;
}
