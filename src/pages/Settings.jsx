import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Save, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAIConfig, saveAIConfig, aiChat } from "@/config/aiConfig";

const PROVIDERS = [
  { id: "ollama", label: "Ollama Cloud", desc: "Llama 3.2 via Ollama.com API" },
  { id: "gemini", label: "Google Gemini", desc: "Gemini 1.5 Flash" },
  { id: "base44", label: "Base44 (Claude)", desc: "Claude Sonnet (uses credits)" }
];

export default function Settings() {
  const [config, setConfig] = useState(getAIConfig());
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  function handleSave() {
    saveAIConfig(config);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    saveAIConfig(config);
    try {
      const reply = await aiChat("Odpovídej česky, krátce.", "Řekni 'funguje' jedním slovem.");
      setTestResult({ ok: true, text: reply.slice(0, 200) });
    } catch (err) {
      setTestResult({ ok: false, text: err.message });
    }
    setTesting(false);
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
      <p className="text-sm text-muted-foreground mb-8">AI poskytovatel a klíče</p>

      <section className="mb-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> AI Poskytovatel
        </h2>
        <div className="grid sm:grid-cols-3 gap-3 mb-6">
          {PROVIDERS.map(p => (
            <button
              key={p.id}
              onClick={() => setConfig({ ...config, provider: p.id })}
              className={`text-left p-4 rounded-xl border transition-colors ${
                config.provider === p.id
                  ? "bg-primary/10 border-primary/40"
                  : "bg-card/40 border-border/50 hover:border-border"
              }`}
            >
              <p className="font-medium text-sm">{p.label}</p>
              <p className="text-xs text-muted-foreground mt-1">{p.desc}</p>
            </button>
          ))}
        </div>

        {config.provider === "ollama" && (
          <div className="space-y-3 bg-card/40 border border-border/50 rounded-xl p-4">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">API klíč</label>
              <Input
                type="password"
                value={config.ollamaApiKey}
                onChange={(e) => setConfig({ ...config, ollamaApiKey: e.target.value })}
                placeholder="ollama_..."
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Model</label>
              <Input
                value={config.ollamaModel}
                onChange={(e) => setConfig({ ...config, ollamaModel: e.target.value })}
                placeholder="llama3.2"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Base URL</label>
              <Input
                value={config.ollamaBaseUrl}
                onChange={(e) => setConfig({ ...config, ollamaBaseUrl: e.target.value })}
              />
            </div>
          </div>
        )}

        {config.provider === "gemini" && (
          <div className="space-y-3 bg-card/40 border border-border/50 rounded-xl p-4">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">API klíč</label>
              <Input
                type="password"
                value={config.geminiApiKey}
                onChange={(e) => setConfig({ ...config, geminiApiKey: e.target.value })}
                placeholder="AIza..."
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Model</label>
              <Input
                value={config.geminiModel}
                onChange={(e) => setConfig({ ...config, geminiModel: e.target.value })}
                placeholder="gemini-1.5-flash"
              />
            </div>
          </div>
        )}

        {config.provider === "base44" && (
          <div className="bg-card/40 border border-border/50 rounded-xl p-4 text-sm text-muted-foreground">
            Používá vestavěnou Base44 LLM integraci (Claude Sonnet). Spotřebovává kredity.
          </div>
        )}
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
            {testResult.ok ? `✓ ${testResult.text}` : `✗ ${testResult.text}`}
          </span>
        )}
      </div>
    </div>
  );
}