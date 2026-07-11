import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Save, CheckCircle2, Loader2, Sparkles, Info, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { saveAIConfig, aiChat } from "@/config/aiConfig";
import { useAI } from "@/context/AIContext";

const PROVIDERS = [
  { id: "auto", label: "Auto", desc: "Vybere podle dostupnosti" },
  { id: "ollama", label: "Ollama Cloud", desc: "Open-source modely" },
  { id: "gemini", label: "Google Gemini", desc: "Rychlý, výborná čeština" },
  { id: "openrouter", label: "OpenRouter", desc: "Stovky modelů, jeden klíč" },
  { id: "base44", label: "Base44 (Claude)", desc: "Nejkvalitnější, kredity" }
];

const OLLAMA_MODELS = {
  recommended: [
    { id: "qwen2.5:72b", label: "Qwen 2.5 7B — nejlepší pro češtinu" },
    { id: "mistral:7b", label: "Mistral 7B — rychlý, dobrá čeština" },
  ],
  general: [
    { id: "llama3.2", label: "Llama 3.2 — default" },
    { id: "llama3.1:8b", label: "Llama 3.1 8B" },
    { id: "gemma3:4b", label: "Gemma 3 4B" },
    { id: "gpt-oss:120b", label: "GPT-OSS 120B (Ollama Cloud)" },
  ]
};

const GEMINI_MODELS = [
  { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash — nejrychlejší, výborná čeština ⭐" },
  { id: "gemini-1.5-pro", label: "Gemini 1.5 Pro — nejkvalitnější" },
  { id: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
];

const BASE44_MODELS = [
  { id: "claude_sonnet_4_6", label: "Claude Sonnet 4.6 — nejlepší čeština ⭐" },
  { id: "claude_opus_4_6", label: "Claude Opus 4.6 — nejvýkonnější" },
  { id: "claude_haiku_4_5_20251001", label: "Claude Haiku 4.5 — nejrychlejší" },
  { id: "automatic", label: "Automatic — Base44 vybere sám" },
];

const OPENROUTER_MODELS = {
  auto: [
    { id: "openrouter/auto", label: "Auto — OpenRouter vybere model" },
  ],
  free: [
    { id: "google/gemini-2.0-flash-exp:free", label: "Gemini 2.0 Flash (free)" },
    { id: "meta-llama/llama-3.3-70b-instruct:free", label: "Llama 3.3 70B (free)" },
    { id: "deepseek/deepseek-r1:free", label: "DeepSeek R1 (free)" },
    { id: "qwen/qwen-2.5-72b-instruct:free", label: "Qwen 2.5 72B (free)" },
  ],
  premium: [
    { id: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet" },
    { id: "openai/gpt-4o-mini", label: "GPT-4o mini" },
    { id: "google/gemini-2.0-flash-001", label: "Gemini 2.0 Flash" },
    { id: "deepseek/deepseek-chat", label: "DeepSeek Chat" },
    { id: "meta-llama/llama-3.3-70b-instruct", label: "Llama 3.3 70B" },
  ]
};

export default function Settings() {
  const { config, updateConfig } = useAI();
  const [draft, setDraft] = useState(config);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [ollamaModels, setOllamaModels] = useState([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelsError, setModelsError] = useState(null);

  async function fetchOllamaModels() {
    if (!draft.ollamaApiKey) {
      setModelsError("Zadejte API klíč");
      return;
    }
    setLoadingModels(true);
    setModelsError(null);
    try {
      const res = await base44.functions.invoke("ollamaModels", {
        apiKey: draft.ollamaApiKey,
        baseUrl: draft.ollamaBaseUrl,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setOllamaModels(res.data?.models || []);
    } catch (err) {
      setModelsError(err.message);
    }
    setLoadingModels(false);
  }

  useEffect(() => {
    if (draft.provider === "ollama" && ollamaModels.length === 0 && draft.ollamaApiKey) {
      fetchOllamaModels();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.provider]);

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
      const reply = await aiChat("Odpovídej česky, krátce.", "Řekni 'funguje' jedním slovem.");
      setTestResult({ ok: true, text: (reply || "").slice(0, 50) });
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
      <p className="text-sm text-muted-foreground mb-6">AI poskytovatel, modely a klíče</p>

      {/* Czech tip */}
      <div className="mb-6 bg-primary/5 border border-primary/20 rounded-xl p-3 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-primary mt-0.5 shrink-0" />
        <p className="text-xs text-foreground/80 leading-relaxed">
          <strong>Pro nejlepší výsledky v češtině doporučujeme:</strong> Gemini 2.0 Flash (rychlost) nebo Claude Sonnet (kvalita).
        </p>
      </div>

      <section className="mb-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> AI Poskytovatel
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {PROVIDERS.map(p => (
            <button
              key={p.id}
              onClick={() => setField("provider", p.id)}
              className={`text-left p-4 rounded-xl border transition-colors ${
                draft.provider === p.id
                  ? "bg-primary/10 border-primary/40"
                  : "bg-card/40 border-border/50 hover:border-border"
              }`}
            >
              <p className="font-medium text-sm">{p.label}</p>
              <p className="text-xs text-muted-foreground mt-1">{p.desc}</p>
            </button>
          ))}
        </div>

        {draft.provider === "auto" && (
          <div className="space-y-2 bg-card/40 border border-border/50 rounded-xl p-4 text-xs text-muted-foreground">
            <p>Billy vybere providera podle toho, co je dostupné:</p>
            <ol className="list-decimal list-inside space-y-0.5 ml-1">
              <li>Gemini (pokud máš API klíč níže)</li>
              <li>Ollama Cloud (pokud máš API klíč níže)</li>
              <li>Base44 / Claude (fallback, používá kredity)</li>
            </ol>
            <p className="pt-1">Klíče zadej v sekcích konkrétních providerů — Auto je pak použije.</p>
          </div>
        )}

        {draft.provider === "ollama" && (
          <div className="space-y-3 bg-card/40 border border-border/50 rounded-xl p-4">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">API klíč</label>
              <Input
                type="password"
                value={draft.ollamaApiKey}
                onChange={(e) => setField("ollamaApiKey", e.target.value)}
                placeholder="ollama_..."
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-muted-foreground">Model</label>
                <button
                  type="button"
                  onClick={fetchOllamaModels}
                  disabled={loadingModels || !draft.ollamaApiKey}
                  className="text-[10px] text-primary hover:underline disabled:opacity-40 flex items-center gap-1"
                >
                  {loadingModels ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                  {loadingModels ? "Načítám..." : "Načíst modely"}
                </button>
              </div>
              <Select value={draft.ollamaModel} onValueChange={v => setField("ollamaModel", v)}>
                <SelectTrigger>
                  <SelectValue placeholder={ollamaModels.length === 0 ? "Načtěte modely z Ollama" : "Vyberte model"} />
                </SelectTrigger>
                <SelectContent>
                  {ollamaModels.length > 0 ? (
                    <SelectGroup>
                      <SelectLabel>Dostupné na účtu</SelectLabel>
                      {ollamaModels.map(m => (
                        <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                      ))}
                    </SelectGroup>
                  ) : (
                    <>
                      <SelectGroup>
                        <SelectLabel>Doporučeno pro češtinu</SelectLabel>
                        {OLLAMA_MODELS.recommended.map(m => (
                          <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                        ))}
                      </SelectGroup>
                      <SelectGroup>
                        <SelectLabel>Obecné</SelectLabel>
                        {OLLAMA_MODELS.general.map(m => (
                          <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                        ))}
                      </SelectGroup>
                    </>
                  )}
                </SelectContent>
              </Select>
              {modelsError && (
                <p className="text-[10px] text-destructive mt-1.5">{modelsError}</p>
              )}
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Base URL</label>
              <Input
                value={draft.ollamaBaseUrl}
                onChange={(e) => setField("ollamaBaseUrl", e.target.value)}
              />
            </div>
          </div>
        )}

        {draft.provider === "gemini" && (
          <div className="space-y-3 bg-card/40 border border-border/50 rounded-xl p-4">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">API klíč</label>
              <Input
                type="password"
                value={draft.geminiApiKey}
                onChange={(e) => setField("geminiApiKey", e.target.value)}
                placeholder="AIza..."
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Model</label>
              <Select value={draft.geminiModel} onValueChange={v => setField("geminiModel", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Vyberte model" />
                </SelectTrigger>
                <SelectContent>
                  {GEMINI_MODELS.map(m => (
                    <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {draft.provider === "openrouter" && (
          <div className="space-y-3 bg-card/40 border border-border/50 rounded-xl p-4">
            <p className="text-xs text-muted-foreground">
              API klíč je uložený na serveru (secrets). Stačí vybrat model — OpenRouter zpřístupní stovky modelů přes jeden klíč.
            </p>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Model</label>
              <Select value={draft.openrouterModel} onValueChange={v => setField("openrouterModel", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Vyberte model" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Auto</SelectLabel>
                    {OPENROUTER_MODELS.auto.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Free modely</SelectLabel>
                    {OPENROUTER_MODELS.free.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Premium modely</SelectLabel>
                    {OPENROUTER_MODELS.premium.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {draft.provider === "base44" && (
          <div className="space-y-3 bg-card/40 border border-border/50 rounded-xl p-4">
            <p className="text-xs text-muted-foreground">
              Používá vestavěnou Base44 LLM integraci. Spotřebovává kredity.
            </p>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Model</label>
              <Select value={draft.base44Model} onValueChange={v => setField("base44Model", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Vyberte model" />
                </SelectTrigger>
                <SelectContent>
                  {BASE44_MODELS.map(m => (
                    <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
            {testResult.ok ? `✓ "${testResult.text}"` : `✗ ${testResult.text}`}
          </span>
        )}
      </div>
    </div>
  );
}