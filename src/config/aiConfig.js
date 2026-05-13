const DEFAULT_CONFIG = {
  provider: "ollama",
  ollamaApiKey: "c1da7756dac84ffe8cec1ea02486a407.QL0nNODUrOIa2yEW_DXJP2HN",
  ollamaModel: "llama3.2",
  ollamaBaseUrl: "https://ollama.com/api/chat",
  geminiApiKey: "",
  geminiModel: "gemini-1.5-flash",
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

export async function aiChat(systemPrompt, userMessage) {
  const config = getAIConfig();

  try {
    if (config.provider === "ollama") {
      const res = await fetchWithTimeout(config.ollamaBaseUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${config.ollamaApiKey}` },
        body: JSON.stringify({
          model: config.ollamaModel,
          stream: false,
          messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMessage }]
        })
      });
      const data = await res.json();
      return data.message?.content || "";
    }

    if (config.provider === "gemini") {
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

    if (config.provider === "base44") {
      // Use Base44's built-in LLM integration
      const { base44 } = await import("@/api/base44Client");
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `${systemPrompt}\n\n---\n\n${userMessage}`,
        model: "claude_sonnet_4_6"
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