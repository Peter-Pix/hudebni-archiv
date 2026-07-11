import { createClientFromRequest } from 'npm:@base44/sdk@0.8.37';

const PRICES = {
  hobby_monthly: 'price_1Ts50gBCVAMnnmRAPxo2GiuF',
  hobby_annual: 'price_1Ts50gBCVAMnnmRA59P2OGkz',
  pro_monthly: 'price_1Ts50gBCVAMnnmRA7WiIbQUT',
  pro_annual: 'price_1Ts50gBCVAMnnmRAzyhVeImi'
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { tier, cycle } = await req.json();
    if (!['hobby', 'pro'].includes(tier)) return Response.json({ error: 'Neplatný plán.' }, { status: 400 });
    if (!['monthly', 'annual'].includes(cycle)) return Response.json({ error: 'Neplatné fakturační období.' }, { status: 400 });

    const priceId = PRICES[`${tier}_${cycle}`];
    if (!priceId) return Response.json({ error: 'Cena není nakonfigurována.' }, { status: 500 });

    const secretKey = Deno.env.get('STRIPE_SECRET_KEY');
    if (!secretKey) {
      console.error('stripeCheckout: STRIPE_SECRET_KEY missing');
      return Response.json({ error: 'Stripe klíč není nastaven.' }, { status: 500 });
    }

    let origin = req.headers.get('origin');
    if (!origin) {
      const ref = req.headers.get('referer');
      origin = ref ? new URL(ref).origin : 'https://app.base44.com';
    }

    const appId = Deno.env.get('BASE44_APP_ID') || '';
    const params = new URLSearchParams();
    params.append('mode', 'subscription');
    params.append('line_items[0][price]', priceId);
    params.append('line_items[0][quantity]', '1');
    if (user.email) params.append('customer_email', user.email);
    params.append('success_url', `${origin}/pricing?checkout=success`);
    params.append('cancel_url', `${origin}/pricing?checkout=cancelled`);
    params.append('metadata[user_id]', user.id);
    params.append('metadata[tier]', tier);
    params.append('metadata[cycle]', cycle);
    params.append('metadata[base44_app_id]', appId);
    params.append('subscription_data[metadata][user_id]', user.id);
    params.append('subscription_data[metadata][tier]', tier);
    params.append('subscription_data[metadata][cycle]', cycle);
    params.append('subscription_data[metadata][base44_app_id]', appId);

    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params.toString()
    });

    const data = await r.json();
    if (!r.ok) {
      console.error('stripeCheckout stripe error', r.status, JSON.stringify(data));
      return Response.json({ error: data.error?.message || 'Stripe chyba.' }, { status: r.status });
    }
    return Response.json({ url: data.url });
  } catch (error) {
    console.error('stripeCheckout error', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});