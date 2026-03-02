"use client";

import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

export function ImportExportCard() {
  const pushToast = useUiStore((state) => state.pushToast);
  const [loading, setLoading] = useState(false);
  const [json, setJson] = useState("");

  async function exportJson() {
    setLoading(true);
    try {
      const payload = await fetchJson<Record<string, unknown>>("/api/export");
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `memoculture-export-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      pushToast({ message: "Export JSON généré", type: "success" });
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "Erreur", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function importJson() {
    setLoading(true);
    try {
      const parsed = JSON.parse(json);
      await fetchJson("/api/import", {
        method: "POST",
        body: JSON.stringify(parsed)
      });
      pushToast({ message: "Import terminé", type: "success" });
      setJson("");
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "JSON invalide", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-3 p-5">
      <CardTitle>Import / Export JSON</CardTitle>
      <CardDescription>Exportez vos données et restaurez-les facilement.</CardDescription>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" disabled={loading} onClick={exportJson}>
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
        <Button variant="accent" disabled={loading || !json.trim()} onClick={importJson}>
          <Upload className="mr-2 h-4 w-4" />
          Import
        </Button>
      </div>
      <Textarea
        placeholder='Collez un JSON { "items": [...] } ici'
        value={json}
        onChange={(event) => setJson(event.target.value)}
      />
    </Card>
  );
}
