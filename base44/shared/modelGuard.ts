export const MAX_OUTPUT_TOKENS = 2048;

const GEMINI_RE = /^(?!.*\.\.)gemini-[A-Za-z0-9.-]{1,80}$/;
const OLLAMA_RE = /^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9._-]{0,80}(?::[A-Za-z0-9._-]{1,40})?$/;

const OPENROUTER_ALLOWED = new Set([
  'openrouter/auto',
  'openai/gpt-5.6-luna',
  'anthropic/claude-sonnet-4',
  'deepseek/deepseek-chat',
  'deepseek/deepseek-r1',
  'openai/gpt-4o-mini',
  'meta-llama/llama-3.3-70b-instruct:free',
]);

export function geminiModelOrNull(model) {
  if (model == null || model === '') return 'gemini-3-flash-preview';
  return typeof model === 'string' && GEMINI_RE.test(model) ? model : null;
}

export function openRouterModelOrNull(model) {
  if (model == null || model === '') return 'openrouter/auto';
  return typeof model === 'string' && OPENROUTER_ALLOWED.has(model) ? model : null;
}

export function ollamaModelOrNull(model) {
  if (model == null || model === '') return 'llama3.2';
  return typeof model === 'string' && OLLAMA_RE.test(model) ? model : null;
}