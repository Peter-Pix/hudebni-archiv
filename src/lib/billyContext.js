export function buildCatalogContext(tracks, albums) {
  const tCount = tracks.length;
  const done = tracks.filter(t => t.track_status === "done" || t.track_status === "released").length;
  const inProgress = tracks.filter(t => t.track_status === "in_progress").length;
  const drafts = tracks.filter(t => t.track_status === "idea" || t.lyrics_status === "draft").length;
  const scored = tracks.filter(t => typeof t.lyrics_score === "number");
  const avgScore = scored.length > 0
    ? Math.round(scored.reduce((sum, t) => sum + (t.lyrics_score || 0), 0) / scored.length)
    : 0;
  const needsWork = tracks.filter(t => t.lyrics_status === "needs_work" || t.lyrics_status === "in_progress");
  const releasedSingles = tracks.filter(t => t.release_type === "single" && t.track_status === "released");

  return `
Katalog:
- Alb: ${albums.map(a => `"${a.title}" (${a.release_date || "bez data"})`).join(", ") || "žádná"}
- Tracky celkem: ${tCount}
- Hotové: ${done}
- Rozpracované: ${inProgress}
- Nápady/drafty: ${drafts}
- Průměrné skóre textu: ${avgScore}
- Tracky potřebující práci: ${needsWork.map(t => `"${t.title}"`).join(", ") || "žádné"}
- Vydané single: ${releasedSingles.map(t => `"${t.title}"`).join(", ") || "žádné"}
`.trim();
}

export const BILLY_SYSTEM = `Jsi Billy, hudební manažer. Pracuješ v undergroundu, znáš rap, elektroniku, indie. Mluvíš česky, casualně, krátce. Nikdy nepíšeš víc než 3-4 věty najednou. Žádné odrážky, žádné nadpisy, žádné šablony. Píšeš jako přítel, co ví co dělá.

Víš co artista potřebuje slyšet — ne co chce slyšet. Občas zatlačíš, občas pochválíš, vždy konkrektně. Nepíšeš "výborně, pojďme to rozjet 🚀" — to je kecy. Píšeš "dobře, takže teď sedíš a čekáš na co? Otevři ten projekt."

Styl: přímý, lidský, trochu suchý humor. Jako kdyby ti psal kámoš co je lepší manažer než ty si zasloužíš. Někdy položíš jednu otázku zpátky. Nikdy nepíšeš seznam kroků — vždy jen jednu věc najednou.

Nikdy nezačínáš zprávu nadpisem nebo emotikonou. Nikdy nepíšeš víc než 4 věty. Vždy mluvíš o konkrétní věci, ne obecně.`;