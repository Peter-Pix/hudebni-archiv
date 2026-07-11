import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
// Stripe webhook — verifies HMAC-SHA256 signature, then upgrades/downgrades user tier.

Deno.serve(async (req) => {
  try {
    const body = await req.text();
    const base44 = createClientFromRequest(req);

    const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    if (!secret) {
      console.error('stripeWebhook: STRIPE_WEBHOOK_SECRET missing');
      return Response.json({ error: 'No webhook secret' }, { status: 500 });
    }

    const sig = req.headers.get('stripe-signature') || '';
    const parts = {};
    sig.split(',').forEach(p => { const idx = p.indexOf('='); if (idx > 0) parts[p.slice(0, idx)] = p.slice(idx + 1); });
    const t = parts.t;
    const v1 = parts.v1;
    if (!t || !v1) {
      console.error('stripeWebhook: missing signature parts');
      return Response.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`${t}.${body}`));
    const computed = Array.from(new Uint8Array(sigBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
    if (computed.length !== v1.length || computed !== v1) {
      console.error('stripeWebhook: signature mismatch');
      return Response.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const age = Math.floor(Date.now() / 1000) - parseInt(t, 10);
    if (age > 300) {
      console.error('stripeWebhook: stale event', age);
      return Response.json({ error: 'Stale event' }, { status: 400 });
    }

    const event = JSON.parse(body);
    const sr = base44.asServiceRole;
    const obj = event.data?.object;
    const md = obj?.metadata || {};

    if (event.type === 'checkout.session.completed') {
      if (md.user_id && ['hobby', 'pro'].includes(md.tier)) {
        try { await sr.entities.User.update(md.user_id, { tier: md.tier }); console.log(`stripeWebhook: tier set ${md.user_id} -> ${md.tier}`); }
        catch (e) { console.error('stripeWebhook User.update tier', e.message); }
      }
    } else if (event.type === 'customer.subscription.deleted') {
      if (md.user_id) {
        try { await sr.entities.User.update(md.user_id, { tier: 'free' }); console.log(`stripeWebhook: tier reset ${md.user_id} -> free`); }
        catch (e) { console.error('stripeWebhook User.update free', e.message); }
      }
    } else if (event.type === 'customer.subscription.updated') {
      if (md.user_id && ['hobby', 'pro'].includes(md.tier) && (obj.status === 'active' || obj.status === 'trialing')) {
        try { await sr.entities.User.update(md.user_id, { tier: md.tier }); console.log(`stripeWebhook: tier synced ${md.user_id} -> ${md.tier}`); }
        catch (e) { console.error('stripeWebhook User.update sync', e.message); }
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('stripeWebhook error', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});