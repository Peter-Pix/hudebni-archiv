const DONE_POST = new Set(["published"]);
const DONE_MILESTONE = new Set(["done", "skipped"]);

export const CAMPAIGN_STATUS_LABELS = {
  planning: "Plánování",
  active: "Běží",
  completed: "Dokončeno",
};

export function campaignItems(posts, milestones, campaignId) {
  return {
    posts: (posts || []).filter(p => p.campaign_id === campaignId),
    milestones: (milestones || []).filter(m => m.campaign_id === campaignId),
  };
}

export function isPostDone(post) {
  return DONE_POST.has(post.status);
}

export function isMilestoneDone(milestone) {
  return DONE_MILESTONE.has(milestone.status);
}

export function campaignProgress({ posts, milestones }) {
  const total = posts.length + milestones.length;
  const done = posts.filter(isPostDone).length + milestones.filter(isMilestoneDone).length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  let status = "planning";
  if (total > 0) {
    if (done === total) {
      status = "completed";
    } else if (done > 0) {
      status = "active";
    } else {
      const today = new Date().toISOString().slice(0, 10);
      const dates = [
        ...posts.map(p => p.scheduled_date),
        ...milestones.map(m => m.scheduled_date),
      ].filter(Boolean);
      if (dates.some(d => d <= today)) status = "active";
    }
  }

  return { total, done, percent, status };
}