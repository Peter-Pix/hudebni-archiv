import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

const TIER_LIMITS = {
  free: { daily: 10, monthly: 100 },
  hobby: { daily: 100, monthly: 1000 },
  pro: { daily: 200, monthly: 5000 }
};
// Sazby Gemini 3 Flash Preview ($/token) — používáme jako blended odhad nákladů napříč providery.
const IN_RATE = 0.5 / 1e6;
const OUT_RATE = 3.0 / 1e6;

function todayStr() { return new Date().toISOString().slice(0, 10); }
function monthStr() { return new Date().toISOString().slice(0, 7); }

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me();
    if (!caller || caller.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const sr = base44.asServiceRole;
    const users = await sr.entities.User.list('-created_date', 500);
    const counters = await sr.entities.UsageCounter.list('-updated_date', 500);

    const byUser = {};
    for (const c of counters) byUser[c.created_by_id] = c;

    const today = todayStr();
    const month = monthStr();

    const rows = users.map(u => {
      const tier = u.role === 'admin' ? 'pro' : (u.tier || 'free');
      const limits = u.role === 'admin' ? null : (TIER_LIMITS[tier] || null);
      const c = byUser[u.id];
      const sameDay = c && c.daily_date === today;
      const sameMonth = c && c.monthly_date === month;
      const dailyUsed = sameDay ? (c.daily_count || 0) : 0;
      const monthlyUsed = sameMonth ? (c.monthly_count || 0) : 0;
      const dailyIn = sameDay ? (c.daily_input_tokens || 0) : 0;
      const dailyOut = sameDay ? (c.daily_output_tokens || 0) : 0;
      const monthlyIn = sameMonth ? (c.monthly_input_tokens || 0) : 0;
      const monthlyOut = sameMonth ? (c.monthly_output_tokens || 0) : 0;
      const dailyCost = dailyIn * IN_RATE + dailyOut * OUT_RATE;
      const monthlyCost = monthlyIn * IN_RATE + monthlyOut * OUT_RATE;
      return {
        id: u.id,
        name: u.full_name,
        email: u.email,
        role: u.role,
        tier,
        dailyUsed,
        dailyLimit: limits ? limits.daily : null,
        monthlyUsed,
        monthlyLimit: limits ? limits.monthly : null,
        unlimited: u.role === 'admin',
        dailyTokens: dailyIn + dailyOut,
        monthlyTokens: monthlyIn + monthlyOut,
        dailyCost: Number(dailyCost.toFixed(4)),
        monthlyCost: Number(monthlyCost.toFixed(2)),
        lastActive: c ? c.updated_date : null
      };
    });

    const totals = {
      users: users.length,
      dailyCalls: rows.reduce((s, r) => s + r.dailyUsed, 0),
      monthlyCalls: rows.reduce((s, r) => s + r.monthlyUsed, 0),
      monthlyTokens: rows.reduce((s, r) => s + r.monthlyTokens, 0),
      dailyTokens: rows.reduce((s, r) => s + r.dailyTokens, 0),
      monthlyCost: Number(rows.reduce((s, r) => s + r.monthlyCost, 0).toFixed(2)),
      dailyCost: Number(rows.reduce((s, r) => s + r.dailyCost, 0).toFixed(4))
    };

    return Response.json({ rows, totals });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});