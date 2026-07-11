import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const apiKey = Deno.env.get('OPENROUTER_API_KEY');
    if (!apiKey) {
      return Response.json({ error: 'OPENROUTER_API_KEY není nastavený v secrets' }, { status: 500 });
    }

    const { model, systemPrompt, userMessage, temperature } = await req.json();

    const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'X-Title': 'Hudebni Archiv'
      },
      body: JSON.stringify({
        model: model || 'openrouter/auto',
        stream: false,
        temperature: typeof temperature === 'number' ? temperature : 0.7,
        messages: [
          { role: 'system', content: systemPrompt || '' },
          { role: 'user', content: userMessage || '' }
        ]
      })
    });

    if (!orRes.ok) {
      const errText = await orRes.text();
      return Response.json({ error: `OpenRouter API error (${orRes.status}): ${errText}` }, { status: orRes.status });
    }

    const data = await orRes.json();
    const content = data.choices?.[0]?.message?.content || '';
    return Response.json({ content });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});