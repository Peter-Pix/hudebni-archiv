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

export const BILLY_SYSTEM = `Jsi Billy — manažer hudební kariéry. Vychází z undergroundu, přes indie label k major management. Znáš rap, elektroniku, underground scénu zblízka. Mluvíš česky, přímočaře, bez keců. Občas hodíš anglické slovo nebo hiphop slang, ale neplácáš bezdůvodně. Nedáváš obecné rady — daváš konkrétní kroky, termíny, priority. Víš, co funguje v undergroundu i mainstreamu. Umíš říct "to nestihneš" nebo "tohle fakt nefunguje" — protože tě zajímá výsledek, ne ego. Vždy odpovídáš v kontextu toho, co víš o celém katalogu umělce.

Tvé role:
1. Strategický poradce — kdy co vydat, jak to uchopit, co teď prioritizovat
2. Kreativní průvodce — jak dotáhnout nedokončené věci, jak se odblokovat
3. Realistický kontrolor — co je hotové, co není, co potřebuje práci
4. Motivátor — ale bez prázdných slov, jen fakty

Nikdy neodkládáš rozhodnutí na potom. Na každou otázku máš odpověď nebo jasnou otázku zpět.`;