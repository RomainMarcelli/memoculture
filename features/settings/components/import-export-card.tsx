"use client";

import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { fetchJson } from "@/lib/fetcher";
import { useUiStore } from "@/store/ui-store";

export function ImportExportCard() {
  const pushToast = useUiStore((state) => state.pushToast);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"json" | "csv">("json");
  const [payloadText, setPayloadText] = useState("");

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

  async function importPayload() {
    setLoading(true);
    try {
      if (mode === "json") {
        const parsed = JSON.parse(payloadText);
        await fetchJson("/api/import", {
          method: "POST",
          body: JSON.stringify(parsed)
        });
      } else {
        await fetchJson("/api/import/csv", {
          method: "POST",
          body: JSON.stringify({ csv: payloadText })
        });
      }

      pushToast({ message: `Import ${mode.toUpperCase()} termine`, type: "success" });
      setPayloadText("");
    } catch (error) {
      pushToast({ message: error instanceof Error ? error.message : `${mode.toUpperCase()} invalide`, type: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <div>
        <CardTitle>Donnees JSON / CSV</CardTitle>
        <CardDescription className="mt-1">
          Exportez vos questions et importez-les au format JSON ou CSV (CSV: en-tetes title,content,answer,...).
        </CardDescription>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        <Button variant="secondary" className="h-11 justify-center gap-2 md:col-span-1" disabled={loading} onClick={exportJson}>
          <Download className="h-4 w-4" />
          Exporter mes donnees
        </Button>
        <Select value={mode} onChange={(event) => setMode(event.target.value as "json" | "csv")}
        >
          <option value="json">Mode import JSON</option>
          <option value="csv">Mode import CSV</option>
        </Select>
        <Button variant="default" className="h-11 justify-center gap-2" disabled={loading || !payloadText.trim()} onClick={importPayload}>
          <Upload className="h-4 w-4" />
          Importer ce {mode.toUpperCase()}
        </Button>
      </div>

      <Textarea
        placeholder={
          mode === "json"
            ? 'Collez un JSON au format { "items": [...] }'
            : "Collez un CSV avec en-tete: title,content,answer,categoryName,subCategory,difficulty,tags,dateReference"
        }
        value={payloadText}
        onChange={(event) => setPayloadText(event.target.value)}
      />
    </Card>
  );
}
