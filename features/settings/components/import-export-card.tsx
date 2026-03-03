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
      pushToast({ message: "Export JSON genere", type: "success" });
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
      pushToast({ message: "Import termine", type: "success" });
      setJson("");
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : "JSON invalide", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <div>
        <CardTitle>Donnees JSON</CardTitle>
        <CardDescription className="mt-1">Exportez et restaurez vos questions en quelques clics.</CardDescription>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        <Button variant="secondary" className="h-11 justify-center gap-2" disabled={loading} onClick={exportJson}>
          <Download className="h-4 w-4" />
          Exporter mes donnees
        </Button>
        <Button variant="default" className="h-11 justify-center gap-2" disabled={loading || !json.trim()} onClick={importJson}>
          <Upload className="h-4 w-4" />
          Importer ce JSON
        </Button>
      </div>

      <Textarea
        placeholder='Collez un JSON au format { "items": [...] }'
        value={json}
        onChange={(event) => setJson(event.target.value)}
      />
    </Card>
  );
}
