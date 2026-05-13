const SECTION_LABELS = {
  "intro": "Intro",
  "verse": "Sloka",
  "sloka": "Sloka",
  "chorus": "Refrén",
  "refrén": "Refrén",
  "refren": "Refrén",
  "hook": "Hook",
  "bridge": "Bridge",
  "outro": "Outro",
  "pre-chorus": "Pre-chorus",
  "pre-refrén": "Pre-chorus",
};

export const SECTION_TYPES = ["Intro", "Sloka", "Refrén", "Hook", "Bridge", "Pre-chorus", "Outro"];

export const SECTION_COLORS = {
  "Intro": "bg-slate-500/20 text-slate-300 border-slate-500/40",
  "Sloka": "bg-primary/20 text-primary border-primary/40",
  "Refrén": "bg-pink-500/20 text-pink-300 border-pink-500/40",
  "Hook": "bg-amber-500/20 text-amber-300 border-amber-500/40",
  "Bridge": "bg-violet-500/20 text-violet-300 border-violet-500/40",
  "Pre-chorus": "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
  "Outro": "bg-zinc-500/20 text-zinc-300 border-zinc-500/40",
};

export function getSectionColor(type) {
  return SECTION_COLORS[type] || "bg-muted text-muted-foreground border-border";
}

export function parseSections(lyricsText) {
  if (!lyricsText || typeof lyricsText !== "string" || !lyricsText.trim()) {
    return [{ type: "Sloka", label: "Sloka 1", text: "" }];
  }

  // If there are no section markers at all, treat the whole text as a single Sloka
  const hasMarkers = /^\s*(\[.+?\]|##\s*.+)\s*$/m.test(lyricsText);
  if (!hasMarkers) {
    return [{ type: "Sloka", label: "Sloka 1", text: lyricsText.trim() }];
  }

  const lines = lyricsText.split("\n");
  const sections = [];
  let currentSection = null;
  const sectionCounts = {};

  for (const line of lines) {
    const trimmed = line.trim();
    const headerMatch = trimmed.match(/^\[(.+?)\]$/) || trimmed.match(/^##\s*(.+)$/);

    if (headerMatch) {
      if (currentSection) sections.push(currentSection);
      const rawLabel = headerMatch[1].toLowerCase();
      const type = SECTION_LABELS[rawLabel] || headerMatch[1];
      sectionCounts[type] = (sectionCounts[type] || 0) + 1;
      currentSection = {
        type,
        label: sectionCounts[type] > 1 ? `${type} ${sectionCounts[type]}` : type,
        text: ""
      };
    } else {
      if (!currentSection) {
        currentSection = { type: "Sloka", label: "Sloka 1", text: "" };
        sectionCounts["Sloka"] = 1;
      }
      currentSection.text += (currentSection.text ? "\n" : "") + line;
    }
  }
  if (currentSection) sections.push(currentSection);

  // Trim leading/trailing blank lines from each section text
  const cleaned = sections.map(s => ({
    ...s,
    text: s.text.replace(/^\n+|\n+$/g, "")
  }));

  return cleaned.length > 0 ? cleaned : [{ type: "Sloka", label: "Sloka 1", text: "" }];
}

export function sectionsToText(sections) {
  return sections.map(s => `[${s.type}]\n${s.text}`).join("\n\n");
}

export function relabelSections(sections) {
  const counts = {};
  return sections.map(s => {
    counts[s.type] = (counts[s.type] || 0) + 1;
    const total = sections.filter(x => x.type === s.type).length;
    return {
      ...s,
      label: total > 1 ? `${s.type} ${counts[s.type]}` : s.type
    };
  });
}