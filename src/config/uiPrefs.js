const DEFAULT_PREFS = {
  showAdvisor: true,
  showScoreBreakdown: true,
  showSyllableCount: true,
  showCampaignCalendar: false,
  showQuickStats: true,
};

export function getUIPrefs() {
  try {
    const saved = localStorage.getItem("ui_prefs");
    return saved ? { ...DEFAULT_PREFS, ...JSON.parse(saved) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveUIPrefs(prefs) {
  localStorage.setItem("ui_prefs", JSON.stringify(prefs));
}

export function togglePref(key) {
  const prefs = getUIPrefs();
  prefs[key] = !prefs[key];
  saveUIPrefs(prefs);
  return prefs;
}