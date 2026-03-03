"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

type MePayload = {
  id: string;
  email: string;
  name: string | null;
  role: "PLAYER" | "CREATOR" | "ADMIN";
  showKnowledgeDetails: boolean;
  createdAt?: string;
};

type Props = {
  initialEmail: string;
  initialName: string;
  initialRole: "PLAYER" | "CREATOR" | "ADMIN";
  initialShowDetails: boolean;
};

export function ProfileSettingsCard({ initialEmail, initialName, initialRole, initialShowDetails }: Props) {
  const pushToast = useUiStore((state) => state.pushToast);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [role, setRole] = useState(initialRole);
  const [showDetails, setShowDetails] = useState(initialShowDetails);

  useEffect(() => {
    let active = true;
    fetchJson<MePayload>("/api/settings/me")
      .then((data) => {
        if (!active) return;
        setName(data.name ?? "");
        setEmail(data.email);
        setRole(data.role);
        setShowDetails(data.showKnowledgeDetails);
      })
      .catch(() => {
        // Keep server props as fallback.
      });
    return () => {
      active = false;
    };
  }, []);

  async function savePreferences() {
    setLoading(true);
    try {
      await fetchJson("/api/settings/me", {
        method: "PATCH",
        body: JSON.stringify({
          name,
          showKnowledgeDetails: showDetails
        })
      });
      pushToast({ message: "Preferences enregistrees", type: "success" });
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <div>
        <CardTitle>Profil</CardTitle>
        <CardDescription className="mt-1">Gerez votre compte et vos preferences d'affichage.</CardDescription>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">Nom</p>
          <Input value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-slate-400">Email</p>
          <Input value={email} disabled />
        </div>
      </div>

      <div className="space-y-1">
        <p className="text-xs text-slate-400">Role actuel</p>
        <Input value={role === "ADMIN" ? "Administrateur" : role === "CREATOR" ? "Createur" : "Joueur"} disabled />
      </div>

      <label className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-3">
        <div>
          <p className="text-sm text-slate-100">Afficher les details dans Savoir</p>
          <p className="text-xs text-slate-400">Categorie, niveau et date apparaissent sur les cartes.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowDetails((current) => !current)}
          className={`relative h-6 w-11 rounded-full transition ${showDetails ? "bg-primary" : "bg-slate-700"}`}
          aria-label="Activer l'affichage des details"
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${showDetails ? "left-5" : "left-0.5"}`}
          />
        </button>
      </label>

      <Button onClick={savePreferences} disabled={loading} className="w-full md:w-auto">
        <Save className="mr-2 h-4 w-4" />
        Enregistrer
      </Button>
    </Card>
  );
}
