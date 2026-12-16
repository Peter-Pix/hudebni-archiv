const DEFAULT_MODEL = "deepseek-v4.1-flash";
const RETIRED_MODELS = [
  "gemini-3-flash-preview", "gemma3:12b", "gemma3:4b", "deepseek-v4-flash",
  "openai/gpt-5.6-luna", "anthropic/claude-sonnet-4", "deepseek/deepseek-chat",
  "deepseek/deepseek-r1", "openai/gpt-4o-mini", "meta-llama/llama-3.3-70b-instruct:free",
];

// Kurátorvý seznam modelů pro UI (routing je automatický podle ID modelu).
// Ollama modely se načítají dynamicky v Settings — zde nejsou staticky.
const MODELS = [
  { id: "deepseek-v4.1-flash", label: "DeepSeek 4.1 Flash", note: "Výchozí — rychlý, výborná čeština", group: "Doporučené" },
  { id: "kimi-k3.1-pro", label: "Kimi K3.1 Pro", note: "Nejlepší čeština, hluboké uvažování", group: "Doporučené" },
  { id: "deepseek-v4-pro", label: "DeepSeek Pro", note: "Hlubší uvažování, delší texty", group: "Nejvyšší kvalita" },
  { id: "glm-5.4", label: "GLM-5.4", note: "Precizní čeština, dlouhé texty", group: "Nejvyšší kvalita" },
  { id: "mistral-large-4", label: "Mistral Large 4", note: "Evropské jazyky, přirozený styl", group: "Nejvyšší kvalita" },
  { id: "kimi-k3", label: "Kimi K3", note: "Rychlý, dobrá čeština", group: "Rychlé a levné" },
  { id: "minimax-m3.1-flash", label: "MiniMax M3.1 Flash", note: "Rychlý a levný, solidní čeština", group: "Rychlé a levné" },
];

const DEFAULT_CONFIG = { model: DEFAULT_MODEL };

export function getAIConfig() {
  try {
    const saved = localStorage.getItem("ai_config");
    if (!saved) return DEFAULT_CONFIG;
    const parsed = JSON.parse(saved);
    if (RETIRED_MODELS.includes(parsed.model)) return DEFAULT_CONFIG;
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveAIConfig(config) {
  localStorage.setItem("ai_config", JSON.stringify(config));
}

export { MODELS, DEFAULT_MODEL, RETIRED_MODELS };

// Routing podle ID: gemini-* → Gemini API, *.*/* → OpenRouter, ostatní → Ollama.
function proxyForModel(id) {
  if (!id) return "geminiProxy";
  if (id.startsWith("gemini-")) return "geminiProxy";
  if (id.includes("/")) return "openrouterProxy";
  return "ollamaProxy";
}

export async function aiChat(systemPrompt, userMessage) {
  const config = getAIConfig();
  const { base44 } = await import("@/api/base44Client");
  try {
    const res = await base44.functions.invoke(proxyForModel(config.model), {
      model: config.model,
      systemPrompt,
      userMessage,
    });
    if (res.data?.error) throw new Error(res.data.error);
    return res.data?.content || "";
  } catch (err) {
    if (err.name === "AbortError") throw new Error("Požadavek vypršel — zkuste znovu");
    throw err;
  }
}