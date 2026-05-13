const OLLAMA_API_KEY = "c1da7756dac84ffe8cec1ea02486a407.QL0nNODUrOIa2yEW_DXJP2HN";
const BASE_URL = "https://ollama.com/api/chat";
const MODEL = "llama3.2";

export async function ollamaChat(systemPrompt, userMessage) {
  const response = await fetch(BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${OLLAMA_API_KEY}`
    },
    body: JSON.stringify({
      model: MODEL,
      stream: false,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ]
    })
  });
  if (!response.ok) {
    throw new Error(`Ollama API error: ${response.status}`);
  }
  const data = await response.json();
  return data.message?.content || "";
}