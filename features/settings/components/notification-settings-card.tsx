"use client";

import { useEffect, useState } from "react";
import { BellRing, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

type PreferencesPayload = {
  inAppEnabled: boolean;
  emailEnabled: boolean;
};

export function NotificationSettingsCard() {
  const pushToast = useUiStore((state) => state.pushToast);
  const [loading, setLoading] = useState(false);
  const [inAppEnabled, setInAppEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    fetchJson<PreferencesPayload>("/api/notifications/preferences")
      .then((data) => {
        if (!active) return;
        setInAppEnabled(data.inAppEnabled);
        setEmailEnabled(data.emailEnabled);
      })
      .catch(() => {
        // keep defaults
      });
    return () => {
      active = false;
    };
  }, []);

  async function save() {
    setLoading(true);
    try {
      await fetchJson("/api/notifications/preferences", {
        method: "PATCH",
        body: JSON.stringify({
          inAppEnabled,
          emailEnabled
        })
      });
      pushToast({ message: "Preferences notifications enregistrees", type: "success" });
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <div>
        <CardTitle className="inline-flex items-center gap-2">
          <BellRing className="h-4 w-4 text-primary" />
          Notifications de rappel
        </CardTitle>
        <CardDescription className="mt-1">
          Recevez un rappel in-app et/ou email a votre heure ideale de revision.
        </CardDescription>
      </div>

      <label className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-3">
        <div>
          <p className="text-sm text-slate-100">Notifications in-app</p>
          <p className="text-xs text-slate-400">Rappel visible dans l'application.</p>
        </div>
        <input type="checkbox" checked={inAppEnabled} onChange={(event) => setInAppEnabled(event.target.checked)} />
      </label>

      <label className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-3">
        <div>
          <p className="text-sm text-slate-100">Notifications email</p>
          <p className="text-xs text-slate-400">
            Necessite RESEND_API_KEY et RESEND_FROM_EMAIL configures cote serveur.
          </p>
        </div>
        <input type="checkbox" checked={emailEnabled} onChange={(event) => setEmailEnabled(event.target.checked)} />
      </label>

      <Button onClick={save} disabled={loading}>
        <Save className="mr-2 h-4 w-4" />
        Enregistrer les notifications
      </Button>
    </Card>
  );
}
