import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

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

    const { apiKey, baseUrl } = await req.json();

    if (!apiKey) {
      return Response.json({ error: 'Missing API key' }, { status: 400 });
    }

    // Derive tags URL from base chat URL (e.g. https://ollama.com/api/chat -> https://ollama.com/api/tags)
    const chatUrl = safeOllamaUrl(baseUrl || 'https://ollama.com/api/chat');
    const tagsUrl = chatUrl.replace(/\/api\/chat\/?$/, '/api/tags');

    const res = await fetch(tagsUrl, {
      method: 'GET',
      redirect: 'error',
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