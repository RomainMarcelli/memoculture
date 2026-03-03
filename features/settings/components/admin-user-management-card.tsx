"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

type UserItem = {
  id: string;
  email: string;
  name: string | null;
  role: "PLAYER" | "CREATOR" | "ADMIN";
  createdAt: string;
};

type Props = {
  visible: boolean;
};

export function AdminUserManagementCard({ visible }: Props) {
  const pushToast = useUiStore((state) => state.pushToast);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [draftRoles, setDraftRoles] = useState<Record<string, UserItem["role"]>>({});
  const [loading, setLoading] = useState(false);
  const [savingFor, setSavingFor] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    fetchJson<{ items: UserItem[] }>("/api/admin/users")
      .then((payload) => {
        setUsers(payload.items);
        setDraftRoles(
          payload.items.reduce<Record<string, UserItem["role"]>>((acc, user) => {
            acc[user.id] = user.role;
            return acc;
          }, {})
        );
      })
      .catch((error) => {
        pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
      })
      .finally(() => setLoading(false));
  }, [pushToast, visible]);

  async function updateRole(userId: string) {
    setSavingFor(userId);
    try {
      const role = draftRoles[userId];
      if (!role) return;
      await fetchJson(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role })
      });
      setUsers((current) => current.map((user) => (user.id === userId ? { ...user, role } : user)));
      pushToast({ message: "Role mis a jour", type: "success" });
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setSavingFor(null);
    }
  }

  if (!visible) return null;

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-primary" />
        <div>
          <CardTitle>Administration des utilisateurs</CardTitle>
          <CardDescription className="mt-1">
            Definissez qui peut seulement jouer et qui peut aussi creer des questions.
          </CardDescription>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Chargement des utilisateurs...</p>
      ) : users.length === 0 ? (
        <p className="text-sm text-slate-400">Aucun utilisateur inscrit.</p>
      ) : (
        <div className="space-y-3">
          {users.map((user) => (
            <div
              key={user.id}
              className="grid gap-2 rounded-xl border border-slate-700 bg-slate-900/50 p-3 md:grid-cols-[1fr_200px_auto]"
            >
              <div>
                <p className="text-sm font-medium text-slate-100">{user.name || "Utilisateur"}</p>
                <p className="text-xs text-slate-400">{user.email}</p>
              </div>
              <Select
                value={draftRoles[user.id] ?? user.role}
                onChange={(event) =>
                  setDraftRoles((current) => ({
                    ...current,
                    [user.id]: event.target.value as UserItem["role"]
                  }))
                }
              >
                <option value="PLAYER">Joueur</option>
                <option value="CREATOR">Joueur + createur</option>
                <option value="ADMIN">Administrateur</option>
              </Select>
              <Button
                variant="secondary"
                disabled={savingFor === user.id}
                onClick={() => updateRole(user.id)}
                className="md:w-auto"
              >
                Sauvegarder
              </Button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
