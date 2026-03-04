"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Bell, CheckCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

type NotificationItem = {
  id: number;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
};

type Props = {
  initialItems: NotificationItem[];
  initialUnreadCount: number;
};

export function NotificationList({ initialItems, initialUnreadCount }: Props) {
  const pushToast = useUiStore((state) => state.pushToast);
  const [items, setItems] = useState(initialItems);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [loading, setLoading] = useState(false);

  async function markOneRead(id: number) {
    setLoading(true);
    try {
      const payload = await fetchJson<{ ok: boolean; unreadCount: number }>(`/api/notifications/${id}/read`, {
        method: "POST"
      });
      setUnreadCount(payload.unreadCount);
      setItems((current) =>
        current.map((item) => (item.id === id ? { ...item, readAt: item.readAt ?? new Date().toISOString() } : item))
      );
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function markAllRead() {
    setLoading(true);
    try {
      const payload = await fetchJson<{ ok: boolean; unreadCount: number }>("/api/notifications", { method: "PATCH" });
      setUnreadCount(payload.unreadCount);
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })));
      pushToast({ message: "Notifications lues", type: "success" });
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Centre de notifications</CardTitle>
          </div>
          <Badge>{unreadCount} non lue(s)</Badge>
        </div>
        <Button variant="secondary" onClick={markAllRead} disabled={loading || unreadCount === 0}>
          <CheckCheck className="mr-2 h-4 w-4" />
          Tout marquer comme lu
        </Button>
      </Card>

      {items.length === 0 ? (
        <Card className="p-5">
          <CardDescription>Aucune notification pour le moment.</CardDescription>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <Card key={item.id} className={`space-y-2 p-4 ${item.readAt ? "opacity-80" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm">{item.title}</CardTitle>
                {!item.readAt ? <Badge>Nouveau</Badge> : <Badge>Lu</Badge>}
              </div>
              <CardDescription>{item.message}</CardDescription>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-400">{format(new Date(item.createdAt), "dd/MM/yyyy HH:mm")}</p>
                {!item.readAt ? (
                  <Button variant="ghost" size="sm" disabled={loading} onClick={() => void markOneRead(item.id)}>
                    Marquer comme lu
                  </Button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
