// Kvóty AI volání pro všechny tři AI proxy funkce.
// Počítadla zapisuje výhradně server přes service role, protože UsageCounter
// má uzamčený zápis pro běžné uživatele (RLS: create/update/delete jen admin).
// Klient tak nemůže limit obejít přepsáním ani smazáním svého počítadla.

export const TIER_LIMITS = {
  free: { daily: 10, monthly: 100 },
  hobby: { daily: 100, monthly: 1000 },
  pro: { daily: 200, monthly: 5000 }
};

function todayStr() { return new Date().toISOString().slice(0, 10); }
function monthStr() { return new Date().toISOString().slice(0, 7); }

export async function getCounter(base44, user) {
  const day = todayStr(), month = monthStr();
  const sr = base44.asServiceRole;
  const list = await sr.entities.UsageCounter.filter({
    $or: [{ owner_id: user.id }, { created_by_id: user.id }]
  });
  let c = list[0];
  if (!c) {
    return await sr.entities.UsageCounter.create({
      owner_id: user.id,
      daily_count: 0, daily_date: day, monthly_count: 0, monthly_date: month,
      daily_input_tokens: 0, daily_output_tokens: 0, monthly_input_tokens: 0, monthly_output_tokens: 0
    });
  }
  const upd = {};
  if (c.owner_id !== user.id) upd.owner_id = user.id;
  if (c.daily_date !== day) { upd.daily_date = day; upd.daily_count = 0; upd.daily_input_tokens = 0; upd.daily_output_tokens = 0; }
  if (c.monthly_date !== month) { upd.monthly_date = month; upd.monthly_count = 0; upd.monthly_input_tokens = 0; upd.monthly_output_tokens = 0; }
  if (Object.keys(upd).length) {
    await sr.entities.UsageCounter.update(c.id, upd);
    c = { ...c, ...upd };
  }
  return c;
}

export function checkLimits(c, user) {
  if (user.role === 'admin') return null;
  const limits = TIER_LIMITS[user.tier || 'free'];
  if (!limits) return null;
  if (c.daily_count >= limits.daily) return { scope: 'denní', limit: limits.daily, used: c.daily_count };
  if (c.monthly_count >= limits.monthly) return { scope: 'měsíční', limit: limits.monthly, used: c.monthly_count };
  return null;
}

export async function increment(base44, c, inT, outT) {
  await base44.asServiceRole.entities.UsageCounter.updateMany({ id: c.id }, {
    $inc: { daily_count: 1, monthly_count: 1, daily_input_tokens: inT, daily_output_tokens: outT, monthly_input_tokens: inT, monthly_output_tokens: outT }
  });
}