import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { apiKey, model, systemPrompt, userMessage, baseUrl } = await req.json();

    if (!apiKey) {
      return Response.json({ error: 'Missing API key' }, { status: 400 });
    }

    const url = baseUrl || 'https://ollama.com/api/chat';

    const ollamaRes = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || 'llama3.2',
        stream: false,
        messages: [
          { role: 'system', content: systemPrompt || '' },
          { role: 'user', content: userMessage || '' }
        ]
      })
    });

    if (!ollamaRes.ok) {
      const errText = await ollamaRes.text();
      return Response.json({ error: `Ollama API error (${ollamaRes.status}): ${errText}` }, { status: ollamaRes.status });
    }

    const data = await ollamaRes.json();
    const content = data.message?.content || '';
    return Response.json({ content });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});