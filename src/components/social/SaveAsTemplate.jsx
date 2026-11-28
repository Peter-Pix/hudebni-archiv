import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { BookmarkPlus, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SaveAsTemplate({ durationWeeks, goal, plan, defaultName = "", onSaved }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaultName);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save() {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const created = await base44.entities.CampaignTemplate.create({
        name: name.trim(),
        duration_weeks: durationWeeks || 4,
        goal: goal || "",
        campaign_data: plan ? JSON.stringify(plan) : "",
      });
      setSaved(true);
      setOpen(false);
      if (onSaved) onSaved(created);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => { setOpen(true); if (!name) setName(defaultName || ""); }}
        className="gap-1.5"
      >
        {saved ? <Check className="w-3.5 h-3.5 text-primary" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
        {saved ? "Uloženo jako šablona" : "Uložit jako šablonu"}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && save()}
        placeholder="Název šablony…"
        className="h-8 text-xs bg-card/30 border-border/50"
        autoFocus
      />
      <Button size="sm" onClick={save} disabled={saving || !name.trim()} className="h-8 text-xs shrink-0">
        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Uložit"}
      </Button>
      <button onClick={() => setOpen(false)} className="text-xs text-muted-foreground hover:text-foreground shrink-0">Zrušit</button>
    </div>
  );
}