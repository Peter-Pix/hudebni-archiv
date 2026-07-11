import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

function safeOllamaUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new Error('Invalid baseUrl'); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('baseUrl must use http or https');
  if (u.username || u.password) throw new Error('baseUrl must not contain credentials');
  const host = u.hostname.toLowerCase();
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const a = Number(v4[1]); const b = Number(v4[2]);
    if (a === 0 || a === 10 || a === 127 || a >= 224 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127)) {
      throw new Error('baseUrl host is not allowed');
    }
  } else if (host.includes(':')) {
    if (/^(\[)?(::1|0:0:0:0:0:0:0:0|fc|fd|fe80)/i.test(host)) throw new Error('baseUrl host is not allowed');
  } else if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('baseUrl host is not allowed');
  }
  return u.href;
}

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

    const url = safeOllamaUrl(baseUrl || 'https://ollama.com/api/chat');

    const ollamaRes = await fetch(url, {
      method: 'POST',
      redirect: 'error',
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