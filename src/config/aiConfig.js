const DEFAULT_MODEL = "deepseek-v4.1-flash";
const RETIRED_MODELS = ["gemini-3-flash-preview", "gemma3:12b", "gemma3:4b", "deepseek-v4-flash"];

// Kurátorvý seznam modelů pro UI (routing je automatický podle ID modelu).
// Ollama modely se načítají dynamicky v Settings — zde nejsou staticky.
const MODELS = [
  { id: "deepseek-v4.1-flash", label: "DeepSeek 4.1 Flash", note: "Výchozí — rychlý, výborná čeština, levný", group: "Doporučené" },
  { id: "openai/gpt-5.6-luna", label: "GPT-5.6 Luna", note: "Rychlý, výborná čeština", group: "Doporučené" },
  { id: "anthropic/claude-sonnet-4", label: "Claude Sonnet 4", note: "Nejkvalitnější čeština", group: "Nejvyšší kvalita" },
  { id: "deepseek/deepseek-chat", label: "DeepSeek Chat", note: "Kvalitní, levný", group: "Nejvyšší kvalita" },
  { id: "deepseek/deepseek-r1", label: "DeepSeek R1", note: "Uvažující model", group: "Nejvyšší kvalita" },
  { id: "openai/gpt-4o-mini", label: "GPT-4o mini", note: "Rychlý, levný", group: "Rychlé a levné" },
  { id: "meta-llama/llama-3.3-70b-instruct:free", label: "Llama 3.3 70B", note: "Zdarma, občas omezený", group: "Zdarma" },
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