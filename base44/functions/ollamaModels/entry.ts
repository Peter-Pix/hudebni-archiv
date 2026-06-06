import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { apiKey, baseUrl } = await req.json();

    if (!apiKey) {
      return Response.json({ error: 'Missing API key' }, { status: 400 });
    }

    // Derive tags URL from base chat URL (e.g. https://ollama.com/api/chat -> https://ollama.com/api/tags)
    const chatUrl = baseUrl || 'https://ollama.com/api/chat';
    const tagsUrl = chatUrl.replace(/\/api\/chat\/?$/, '/api/tags');

    const res = await fetch(tagsUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });

    if (!res.ok) {
      const errText = await res.text();
      return Response.json({ error: `Ollama tags error (${res.status}): ${errText}` }, { status: res.status });
    }

    const data = await res.json();
    const models = (data.models || []).map(m => ({
      id: m.name || m.model,
      label: m.name || m.model,
      size: m.size,
      modified_at: m.modified_at,
    }));

    return Response.json({ models });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});