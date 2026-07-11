import { createClientFromRequest } from 'npm:@base44/sdk@0.8.37';

const VALID_TIERS = ['free', 'hobby', 'pro'];

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden — pouze admin' }, { status: 403 });

    const { targetUserId, tier } = await req.json();
    if (!targetUserId) return Response.json({ error: 'Chybí targetUserId' }, { status: 400 });
    if (!VALID_TIERS.includes(tier)) return Response.json({ error: 'Neplatný tier' }, { status: 400 });

    await base44.asServiceRole.entities.User.update(targetUserId, { tier });
    return Response.json({ ok: true, targetUserId, tier });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});