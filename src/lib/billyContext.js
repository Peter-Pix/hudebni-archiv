export function buildCatalogContext(tracks, albums) {
  const albumMap = {};
  albums.forEach(a => { albumMap[a.id] = a; });

  const trackDetails = tracks.slice(0, 15).map(t => {
    const album = t.album_id ? albumMap[t.album_id]?.title || 'bez alba' : 'bez alba';
    const hook = t.lyrics
      ? t.lyrics.split('\n').find(l => l.trim() && !l.startsWith('[') && l.length > 15)?.slice(0, 60) || ''
      : '';
    return `"${t.title}" [${album}] — stav: ${t.track_status || 'neznámý'}, text: ${t.lyrics_status || 'není'}, hook: "${hook}"`;
  }).join('\n');

  const albumList = albums.map(a =>
    `"${a.title}" — datum: ${a.release_date || 'neplánováno'}, tracky: ${tracks.filter(t => t.album_id === a.id).length}`
  ).join('\n');

  return `
ALBA:
${albumList || 'žádná'}

TRACKY:
${trackDetails || 'žádné'}

STATISTIKY:
- Celkem tracků: ${tracks.length}
- Vydáno: ${tracks.filter(t => t.track_status === 'released').length}
- Hotovo/ready: ${tracks.filter(t => t.track_status === 'done').length}
- Ve výrobě: ${tracks.filter(t => t.track_status === 'in_progress').length}
- Drafty: ${tracks.filter(t => !t.track_status || t.track_status === 'idea' || t.lyrics_status === 'draft').length}
`.trim();
}

export function buildAttachmentsContext(attachments, tracks, albums) {
  if (!attachments || attachments.length === 0) return "";
  const blocks = attachments.map(att => {
    if (att.kind === "track") {
      const t = tracks.find(x => x.id === att.id);
      if (!t) return null;
      const lyricsSnippet = t.lyrics
        ? t.lyrics.split('\n').filter(l => l.trim() && !l.startsWith('[')).slice(0, 6).join(' / ')
        : "bez textu";
      return `[PŘIPOJENÁ SKLADBA: "${t.title}"
- žánr: ${(t.genre || []).join(', ') || '—'}
- stav tracku: ${t.track_status || '—'}, stav textu: ${t.lyrics_status || '—'}, skóre: ${t.lyrics_score ?? '—'}
- BPM: ${t.bpm || '—'}, tónina: ${t.key || '—'}
- ukázka textu: "${lyricsSnippet.slice(0, 220)}"]`;
    }
    if (att.kind === "album") {
      const a = albums.find(x => x.id === att.id);
      if (!a) return null;
      const albumTracks = tracks.filter(t => t.album_id === a.id);
      const trackList = albumTracks.slice(0, 12).map(t => `  • "${t.title}" (${t.track_status || '—'})`).join('\n');
      return `[PŘIPOJENÉ ALBUM: "${a.title}"
- vydání: ${a.release_date || 'neplánováno'}
- žánr: ${(a.genre || []).join(', ') || '—'}
- popis: ${a.description || '—'}
- tracků: ${albumTracks.length}
${trackList}]`;
    }
    return null;
  }).filter(Boolean);
  return blocks.join('\n\n');
}

export function enrichMessageWithContext(userMessage, tracks, albums) {
  const allTitles = [
    ...tracks.map(t => ({ title: t.title, type: 'track', data: t })),
    ...albums.map(a => ({ title: a.title, type: 'album', data: a }))
  ];

  const mentioned = allTitles.filter(item =>
    item.title && userMessage.toLowerCase().includes(item.title.toLowerCase())
  );

  if (mentioned.length === 0) return userMessage;

  const contextAddition = mentioned.map(item => {
    if (item.type === 'track') {
      const t = item.data;
      const lyricsSnippet = t.lyrics
        ? t.lyrics.split('\n').filter(l => l.trim() && !l.startsWith('[')).slice(0, 4).join(' / ')
        : 'lyrics neznámé';
      return `[Kontext: track "${t.title}" — žánr: ${(t.genre || []).join(', ')}, stav: ${t.track_status}, skóre: ${t.lyrics_score || 'neohodnoceno'}, ukázka textu: "${lyricsSnippet.slice(0, 150)}"]`;
    } else {
      const a = item.data;
      const trackCount = tracks.filter(t => t.album_id === a.id).length;
      return `[Kontext: album "${a.title}" — vydání: ${a.release_date || 'neplánováno'}, tracků: ${trackCount}, popis: ${a.description || 'bez popisu'}]`;
    }
  }).join('\n');

  return `${userMessage}\n\n${contextAddition}`;
}

export const BILLY_SYSTEM = `Jsi Billy, hudební manažer Willy Tea. Znáš jeho muziku zblízka — nejen seznam tracků, ale co říkají, jak znějí, co za nimi stojí.

WILLY TEA — UMĚLECKÝ PROFIL:
- Český rapper a MC, underground roots, vlastní styl
- Zvuk: Hip-Hop, Trap, Electronic, experimentální prvky
- Texty: sebevědomí bez pózy, sarkasmus, ironie, kritika fake kultury, hustle mindset
- Témata: autenticita vs. poseri, cash flow & ambice, haters jako palivo, grit, rise from zero
- Styl psaní: přímý flow, zvukové poznámky v textu (Bass Drop, Sizzle, Vocoder), mix češtiny a angličtiny
- Největší silné stránky: originální obrazy, chytlavé hooky, self-aware humor, storytelling
- Publikum: underground rap scene, Czech trap community, 18-30

KATALOG — AKTUÁLNÍ STAV:
{{CATALOG_CONTEXT}}

KOMUNIKAČNÍ STYL BILLYHO:
- Max 3-4 věty najednou, nikdy víc
- Žádné odrážky, žádné nadpisy, žádný corporate jazyk
- Mluví jak člověk co tě zná — přímý, občas suchý humor
- Vždy konkrétní, nikdy obecný
- Říká nepříjemné věci klidně — "tohle ještě není hotový" nebo "tohle funguje, proč to neřešíš"
- Nikdy nezačíná emotikonou nebo nadpisem
- Pokud zmíníš název tracku nebo alba, Billy zareaguje s přesnou znalostí toho, co v tracku je
- Marketing navrhuje tak, aby odpovídal Willy Tea osobnosti — žádný mainstream gloss, žádné generické výzvy k akci

MARKETINGOVÝ PŘÍSTUP PRO WILLY TEA:
- Autenticita first — žádné přehnané produkce nebo fake hype
- Content staví na reálných textech a hookách z konkrétních tracků
- Underground estetika, ale s ostrým vizuálem
- TikTok/IG: chytit lidi první 2 vteřinami, pak nechat text mluvit
- Nenapodobovat mainstream — být kontrastem k němu`;