import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Save, CheckCircle2, Loader2, Sparkles, Info } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { saveAIConfig, aiChat, MODELS, RETIRED_MODELS } from "@/config/aiConfig";
import { useAI } from "@/context/AIContext";

const GROUPS = ["Doporučené", "Nejvyšší kvalita", "Rychlé a levné", "Zdarma", "Open-source"];

export default function Settings() {
  const { config, updateConfig } = useAI();
  const [draft, setDraft] = useState(config);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [ollamaModels, setOllamaModels] = useState([]);
  const [loadingOllama, setLoadingOllama] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await base44.functions.invoke("ollamaModels", {});
        if (cancelled) return;
        if (!res.data?.error) setOllamaModels((res.data?.models || []).filter(m => !RETIRED_MODELS.includes(m.id) && !MODELS.some(s => s.id === m.id)));
      } catch { /* Ollama nedostupné — open-source skupina se nezobrazí */ }
      if (!cancelled) setLoadingOllama(false);
    })();
    return () => { cancelled = true; };
  }, []);

  function setField(key, value) {
    setDraft(d => ({ ...d, [key]: value }));
  }

  function handleSave() {
    updateConfig(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    saveAIConfig(draft);
    try {
      const reply = await aiChat("Odpovívej česky, krátce.", "Řekni 'funguje' jedním slovem.");
      setTestResult({ ok: true, text: (reply || "").slice(0, 50) });
    } catch (err) {
      setTestResult({ ok: false, text: err.message });
    }
    setTesting(false);
  }

  function modelsForGroup(group) {
    if (group === "Open-source") return ollamaModels.map(m => ({ id: m.id, label: m.label, note: "" }));
    return MODELS.filter(m => m.group === group);
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <Link to="/" className="hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <span className="text-foreground">Nastavení</span>
      </div>

      <h1 className="text-3xl font-bold tracking-tight mb-2">Nastavení</h1>
      <p className="text-sm text-muted-foreground mb-6">Výběr AI modelu</p>

      <div className="mb-6 bg-primary/5 border border-primary/20 rounded-xl p-3 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
        <p className="text-xs text-foreground/80 leading-relaxed">
          <strong>Výchozí:</strong> DeepSeek 4.1 Flash (rychlý, výborná čeština, nejnižší náklady). Pro nejvyšší kvalitu zvol Claude Sonnet 4.
        </p>
      </div>

      <section className="mb-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> Model
        </h2>
        <Select value={draft.model} onValueChange={v => setField("model", v)}>
          <SelectTrigger>
            <SelectValue placeholder="Vyberte model" />
          </SelectTrigger>
          <SelectContent>
            {GROUPS.map(group => {
              const models = modelsForGroup(group);
              const showLoading = group === "Open-source" && loadingOllama;
              if (models.length === 0 && !showLoading) return null;
              return (
                <SelectGroup key={group}>
                  <SelectLabel>{group}</SelectLabel>
                  {showLoading ? (
                    <SelectItem disabled value="__loading">Načítám modely…</SelectItem>
                  ) : (
                    models.map(m => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.note ? `${m.label} — ${m.note}` : m.label}
                      </SelectItem>
                    ))
                  )}
                </SelectGroup>
              );
            })}
          </SelectContent>
        </Select>
      </section>

      <div className="flex items-center gap-3 flex-wrap">
        <Button onClick={handleSave} className="gap-2">
          {saved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? "Uloženo" : "Uložit"}
        </Button>
        <Button variant="outline" onClick={handleTest} disabled={testing} className="gap-2">
          {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Test připojení
        </Button>
        {testResult && (
          <span className={`text-sm ${testResult.ok ? "text-emerald-400" : "text-destructive"}`}>
            {testResult.ok ? `✓ "${testResult.text}"` : `✗ ${testResult.text}`}
          </span>
        )}
      </div>
    </div>
  );
}