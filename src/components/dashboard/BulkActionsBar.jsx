import { useState } from "react";
import { X, Sparkles, Tag, FileDown, Wand2, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { base44 } from "@/api/base44Client";
import { rateLyrics } from "@/lib/agents/ratingAgent";
import { extractToneGuide, unifyTrackToTone } from "@/lib/agents/bulkAgents";

const TRACK_STATUSES = [
  { value: "idea", label: "Nápad" },
  { value: "in_progress", label: "Rozpracováno" },
  { value: "recording", label: "Nahrávání" },
  { value: "mixing", label: "Mix" },
  { value: "done", label: "Hotovo" },
  { value: "released", label: "Vydáno" },
];

const LYRICS_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "in_progress", label: "Rozpracováno" },
  { value: "needs_work", label: "Potřebuje práci" },
  { value: "good", label: "Dobré" },
  { value: "done", label: "Hotovo" },
];

export default function BulkActionsBar({ selectedTracks, onClear, onDone }) {
  const [mode, setMode] = useState(null); // 'rate' | 'status' | 'tag' | 'export' | 'unify' | null
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, label: "" });

  // form state
  const [trackStatus, setTrackStatus] = useState("");
  const [lyricsStatus, setLyricsStatus] = useState("");
  const [tagInput, setTagInput] = useState("");

  const count = selectedTracks.length;

  function reset() {
    setMode(null);
    setBusy(false);
    setProgress({ done: 0, total: 0, label: "" });
    setTrackStatus(""); setLyricsStatus(""); setTagInput("");
  }

  /* --- 1) Bulk rate --- */
  async function runBulkRate() {
    const withLyrics = selectedTracks.filter(t => t.lyrics);
    if (withLyrics.length === 0) { reset(); return; }
    setBusy(true);
    setProgress({ done: 0, total: withLyrics.length, label: "Hodnocení textů" });
    for (let i = 0; i < withLyrics.length; i++) {
      const t = withLyrics[i];
      try {
        const r = await rateLyrics(t.lyrics, t.title);
        await base44.entities.Track.update(t.id, {
          lyrics_score: r.score,
          lyrics_status: r.status,
          lyrics_notes: JSON.stringify(r),
        });
      } catch {}
      setProgress({ done: i + 1, total: withLyrics.length, label: "Hodnocení textů" });
    }
    setBusy(false);
    onDone?.();
    reset();
  }

  /* --- 2) Bulk status change --- */
  async function runStatusChange() {
    if (!trackStatus && !lyricsStatus) return;
    setBusy(true);
    setProgress({ done: 0, total: selectedTracks.length, label: "Aktualizace stavu" });
    for (let i = 0; i < selectedTracks.length; i++) {
      const patch = {};
      if (trackStatus) patch.track_status = trackStatus;
      if (lyricsStatus) patch.lyrics_status = lyricsStatus;
      try { await base44.entities.Track.update(selectedTracks[i].id, patch); } catch {}
      setProgress({ done: i + 1, total: selectedTracks.length, label: "Aktualizace stavu" });
    }
    setBusy(false);
    onDone?.();
    reset();
  }

  /* --- 2b) Bulk tag --- */
  async function runAddTags() {
    const tags = tagInput.split(",").map(s => s.trim()).filter(Boolean);
    if (tags.length === 0) return;
    setBusy(true);
    setProgress({ done: 0, total: selectedTracks.length, label: "Tagování" });
    for (let i = 0; i < selectedTracks.length; i++) {
      const t = selectedTracks[i];
      const merged = Array.from(new Set([...(t.genre || []), ...tags]));
      try { await base44.entities.Track.update(t.id, { genre: merged }); } catch {}
      setProgress({ done: i + 1, total: selectedTracks.length, label: "Tagování" });
    }
    setBusy(false);
    onDone?.();
    reset();
  }

  /* --- 3) Export lyrics to file --- */
  function runExport() {
    const content = selectedTracks
      .filter(t => t.lyrics)
      .map(t => {
        const meta = [
          t.bpm ? `BPM: ${t.bpm}` : null,
          t.key ? `Key: ${t.key}` : null,
          t.genre?.length ? `Žánr: ${t.genre.join(", ")}` : null,
          t.lyrics_score != null ? `Skóre: ${t.lyrics_score}/100` : null,
        ].filter(Boolean).join(" · ");
        return `${"=".repeat(60)}\n${t.title}\n${meta}\n${"=".repeat(60)}\n\n${t.lyrics}\n\n`;
      })
      .join("\n");
    if (!content) { reset(); return; }
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lyrics-export-${new Date().toISOString().split("T")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    reset();
  }

  /* --- 4) Unify tone across album/selection --- */
  async function runUnifyTone() {
    const withLyrics = selectedTracks.filter(t => t.lyrics);
    if (withLyrics.length < 2) { reset(); return; }
    setBusy(true);
    setProgress({ done: 0, total: withLyrics.length + 1, label: "Analýza stylu" });
    const guide = await extractToneGuide(withLyrics);
    setProgress({ done: 1, total: withLyrics.length + 1, label: "Sjednocování textů" });
    for (let i = 0; i < withLyrics.length; i++) {
      const t = withLyrics[i];
      try {
        const newLyrics = await unifyTrackToTone(t.lyrics, t.title, guide);
        if (newLyrics) await base44.entities.Track.update(t.id, { lyrics_v2: newLyrics });
      } catch {}
      setProgress({ done: i + 2, total: withLyrics.length + 1, label: "Sjednocování textů" });
    }
    setBusy(false);
    onDone?.();
    reset();
  }

  return (
    <div className="sticky bottom-4 z-40 mx-auto max-w-4xl">
      <div className="bg-card border border-border/60 rounded-2xl shadow-2xl backdrop-blur-md">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/40">
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center tabular-nums">
              {count}
            </span>
            <span>{count === 1 ? "skladba" : count < 5 ? "skladby" : "skladeb"} vybráno</span>
          </div>
          <div className="flex-1" />
          <button onClick={onClear} className="text-muted-foreground hover:text-foreground p-1 rounded-md">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action buttons */}
        {!mode && !busy && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3">
            <ActionBtn icon={Sparkles} label="Ohodnotit texty" onClick={() => setMode("rate")} />
            <ActionBtn icon={Tag} label="Stav / tagy" onClick={() => setMode("status")} />
            <ActionBtn icon={FileDown} label="Export do souboru" onClick={() => setMode("export")} />
            <ActionBtn icon={Wand2} label="Sjednotit styl AI" onClick={() => setMode("unify")} />
          </div>
        )}

        {/* Rate confirmation */}
        {mode === "rate" && !busy && (
          <ConfirmPanel
            title="Ohromné hodnocení textů"
            description={`Spustím AI hodnocení pro ${selectedTracks.filter(t => t.lyrics).length} z ${count} skladeb (zbývající nemají text).`}
            confirmLabel="Spustit hodnocení"
            onConfirm={runBulkRate}
            onCancel={reset}
            disabled={selectedTracks.filter(t => t.lyrics).length === 0}
          />
        )}

        {/* Status + tags */}
        {mode === "status" && !busy && (
          <div className="p-4 space-y-3">
            <h4 className="text-sm font-medium">Hromadná změna stavu / tagů</h4>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1 block">Stav skladby</label>
                <Select value={trackStatus} onValueChange={setTrackStatus}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Nezměnit" /></SelectTrigger>
                  <SelectContent>
                    {TRACK_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1 block">Stav textu</label>
                <Select value={lyricsStatus} onValueChange={setLyricsStatus}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Nezměnit" /></SelectTrigger>
                  <SelectContent>
                    {LYRICS_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-1">
              <Button size="sm" variant="ghost" onClick={reset}>Zrušit</Button>
              <Button size="sm" onClick={runStatusChange} disabled={!trackStatus && !lyricsStatus}>
                Aplikovat na {count}
              </Button>
            </div>

            <div className="border-t border-border/30 pt-3">
              <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1 block">Přidat tagy (oddělené čárkou)</label>
              <div className="flex gap-2">
                <Input
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  placeholder="trap, melancholic, summer"
                  className="h-9 text-sm flex-1"
                />
                <Button size="sm" onClick={runAddTags} disabled={!tagInput.trim()} className="gap-1.5">
                  <Tag className="w-3.5 h-3.5" />Přidat
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Export confirmation */}
        {mode === "export" && !busy && (
          <ConfirmPanel
            title="Export textů do souboru"
            description={`Stáhnu .txt soubor s texty ${selectedTracks.filter(t => t.lyrics).length} skladeb a jejich metadaty.`}
            confirmLabel="Stáhnout .txt"
            onConfirm={runExport}
            onCancel={reset}
            disabled={selectedTracks.filter(t => t.lyrics).length === 0}
          />
        )}

        {/* Unify */}
        {mode === "unify" && !busy && (
          <ConfirmPanel
            title="Sjednotit styl napříč výběrem"
            description={
              selectedTracks.filter(t => t.lyrics).length < 2
                ? "Potřebuju alespoň 2 skladby s textem."
                : `AI analyzuje styl ${selectedTracks.filter(t => t.lyrics).length} skladeb a sjednotí tón. Upravené verze se uloží jako verze 2 — původní text zůstane.`
            }
            confirmLabel="Spustit sjednocení"
            onConfirm={runUnifyTone}
            onCancel={reset}
            disabled={selectedTracks.filter(t => t.lyrics).length < 2}
          />
        )}

        {/* Progress */}
        {busy && (
          <div className="p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>{progress.label}</span>
              <span className="ml-auto tabular-nums text-muted-foreground">
                {progress.done}/{progress.total}
              </span>
            </div>
            <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${(progress.done / Math.max(progress.total, 1)) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ActionBtn({ icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 p-3 rounded-lg border border-border/40 bg-background/40 hover:bg-card hover:border-primary/40 transition-colors text-xs"
    >
      <Icon className="w-4 h-4 text-primary" />
      <span className="text-center leading-tight">{label}</span>
    </button>
  );
}

function ConfirmPanel({ title, description, confirmLabel, onConfirm, onCancel, disabled }) {
  return (
    <div className="p-4 space-y-3">
      <h4 className="text-sm font-medium">{title}</h4>
      <p className="text-xs text-muted-foreground">{description}</p>
      <div className="flex gap-2 justify-end">
        <Button size="sm" variant="ghost" onClick={onCancel}>Zrušit</Button>
        <Button size="sm" onClick={onConfirm} disabled={disabled} className="gap-1.5">
          <Check className="w-3.5 h-3.5" />{confirmLabel}
        </Button>
      </div>
    </div>
  );
}