const DEFAULT_CONFIG = {
  provider: "auto",
  ollamaApiKey: "c1da7756dac84ffe8cec1ea02486a407.QL0nNODUrOIa2yEW_DXJP2HN",
  ollamaModel: "qwen2.5:72b",
  ollamaBaseUrl: "https://ollama.com/api/chat",
  geminiApiKey: "",
  geminiModel: "gemini-2.5-flash",
  base44Model: "claude_sonnet_4_6",
  openrouterModel: "openrouter/auto",
};

export function getAIConfig() {
  try {
    const saved = localStorage.getItem("ai_config");
    return saved ? { ...DEFAULT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveAIConfig(config) {
  localStorage.setItem("ai_config", JSON.stringify(config));
}

async function fetchWithTimeout(url, options, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function resolveAutoProvider(config) {
  // Priority: Base44 (always available via integration) → Gemini (if key) → Ollama (if key).
  if (config.geminiApiKey) return "gemini";
  if (config.ollamaApiKey) return "ollama";
  return "base44";
}

export async function aiChat(systemPrompt, userMessage) {
  const config = getAIConfig();
  const provider = config.provider === "auto" ? resolveAutoProvider(config) : config.provider;

  try {
    if (provider === "ollama") {
      const { base44 } = await import("@/api/base44Client");
      const res = await base44.functions.invoke("ollamaProxy", {
        apiKey: config.ollamaApiKey,
        model: config.ollamaModel,
        baseUrl: config.ollamaBaseUrl,
        systemPrompt,
        userMessage
      });
      if (res.data?.error) throw new Error(res.data.error);
      return res.data?.content || "";
    }

    if (provider === "gemini") {
      const res = await fetchWithTimeout(`https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts: [{ text: userMessage }] }]
        })
      });
      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    }

    if (provider === "openrouter") {
      const { base44 } = await import("@/api/base44Client");
      const res = await base44.functions.invoke("openrouterProxy", {
        model: config.openrouterModel,
        systemPrompt,
        userMessage
      });
      if (res.data?.error) throw new Error(res.data.error);
      return res.data?.content || "";
    }

    if (provider === "base44") {
      const { base44 } = await import("@/api/base44Client");
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `${systemPrompt}\n\n---\n\n${userMessage}`,
        model: config.base44Model || "claude_sonnet_4_6"
      });
      return typeof result === "string" ? result : (result?.text || "");
    }
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Požadavek vypršel — zkuste znovu");
    }
    throw err;
  }
  return "";
}