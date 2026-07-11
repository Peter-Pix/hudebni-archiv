import { createClientFromRequest } from 'npm:@base44/sdk@0.8.37';

const OLLAMA_URL = 'https://ollama.com/api/chat';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const apiKey = Deno.env.get('OLLAMA_API_KEY');
    if (!apiKey) return Response.json({ error: 'OLLAMA_API_KEY není nastavený v secrets' }, { status: 500 });

    const res = await fetch('https://ollama.com/api/tags', {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    if (!res.ok) {
      const errText = await res.text();
      return Response.json({ error: `Ollama API error (${res.status}): ${errText}` }, { status: res.status });
    }
    const data = await res.json();
    const models = (data.models || []).map(m => ({ id: m.name || m.model, label: m.name || m.model }));
    return Response.json({ models });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});