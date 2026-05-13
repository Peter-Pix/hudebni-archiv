// Backwards-compat shim — routes through unified AI config
import { aiChat } from "@/config/aiConfig";

export async function ollamaChat(systemPrompt, userMessage) {
  return aiChat(systemPrompt, userMessage);
}