// Tiny wrapper that adds abort support to aiChat.
// Returns { controller, call(system, prompt), isAborted() }.
// If aborted, call() resolves to null instead of throwing.
import { aiChat } from "@/config/aiConfig";

export function createAbortableAI() {
  const controller = new AbortController();

  async function call(system, prompt) {
    const promise = aiChat(system, prompt, { signal: controller.signal });
    if (controller.signal.aborted) return null;
    try {
      const result = await promise;
      if (controller.signal.aborted) return null;
      return result;
    } catch (err) {
      if (controller.signal.aborted) return null;
      throw err;
    }
  }

  return {
    controller,
    call,
    isAborted: () => controller.signal.aborted,
  };
}