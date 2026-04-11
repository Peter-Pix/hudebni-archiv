import { useState, useMemo } from "react";
import { Search, BookOpen, Disc3, Music, Upload, ListMusic, Zap, Globe, Star, ChevronDown, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const SECTIONS = [
  {
    id: "getting-started",
    icon: BookOpen,
    color: "text-blue-400",
    bg: "bg-blue-400/10",
    title: "Začínáme s archivem",
    subsections: [
      {
        title: "Co je Hudební Archiv?",
        content: `Hudební Archiv je tvůj centrální prostor pro správu celé diskografie. Slouží jako živá databáze všech tvých skladeb, alb a singlů — s metadaty jako BPM, tónina, žánr, délka a texty.

Archiv ti umožňuje:
• Mít přehled o všech nahrávkách na jednom místě
• Plánovat setlisty přes Playlisty
• Sledovat vývoj tvorby na Časové ose
• Rychle dohledat skladbu podle žánru, BPM nebo tóniny při práci v DAW`
      },
      {
        title: "Jak přidat první skladbu",
        content: `1. Klikni na "Nový obsah" v levém panelu nebo v horní liště na mobilu
2. Zvolte typ: Singl nebo Album
3. Přetáhni MP3/WAV soubor — archiv automaticky analyzuje BPM a tóninu
4. Doplň název (automaticky se předvyplní z názvu souboru), žánry a text
5. Ulož — skladba se okamžitě objeví v Diskografii

💡 Tip: BPM a tónina se detekují automaticky, ale vždy je zkontroluj a případně uprav ručně.`
      },
      {
        title: "Hromadné nahrávání",
        content: `Na stránce alba klikni na "Přidat skladbu" a pak přetáhni více souborů najednou do drop zóny. Každý soubor se zpracuje samostatně — analyzuje BPM, nahraje audio a uloží jako track alba.

Výhody:
• Ušetříš hodiny manuálního zadávání
• Každé stopě můžeš před uložením upravit název
• Pořadí ve frontě odpovídá pořadí tracků v albu`
      }
    ]
  },
  {
    id: "release-types",
    icon: Disc3,
    color: "text-primary",
    bg: "bg-primary/10",
    title: "Singl, EP nebo Album?",
    subsections: [
      {
        title: "Singl — 1 skladba",
        content: `Singl je jedna samostatná skladba vydaná jako nezávislý release.

Kdy vydávat singl:
• Chceš udržovat pozornost fanoušků mezi alby
• Testování nového zvuku nebo žánru
• Promo před vydáním alba ("lead single")
• Spotify algoritmus odměňuje pravidelné releasy

📊 Doporučení:
• Délka: 2:30–3:45 min (ideál pro playlist placement)
• Frekvence: 1 singl každých 4–6 týdnů pro aktivní growth
• Vždy vlož do archivu jako "Singl" — udržíš přehled`
      },
      {
        title: "EP — 3 až 6 skladeb",
        content: `EP (Extended Play) je středová forma — víc než singl, méně než album. Ideální pro umělce, kteří chtějí představit ucelený zvuk bez závazku celého alba.

Kdy vydávat EP:
• Début nebo velký stylový posun
• Tematicky propojená sbírka skladeb
• Chceš být na větších playlistech (Spotify EP sekce)
• Nemáš dost materiálu na celé album

📊 Doporučení:
• Počet tracků: 3–6
• Celková délka: 12–25 minut
• Alespoň 1 "singl" EP jako lead track před vydáním
• V archivu vytvoř Album a nastav typ tracků jako "album_track"`
      },
      {
        title: "Album — 7+ skladeb",
        content: `Album je komplexní umělecká výpověď. Nese největší váhu z hlediska presttiže, ale také vyžaduje nejvíce přípravy a marketingu.

Kdy vydávat album:
• Máš dostatek kvalitního materiálu (min. 7 silných tracků)
• Chceš definovat svůj sound a image
• Máš marketingový plán na 3–6 měsíců dopředu

📊 Doporučení:
• Počet tracků: 7–14 (ideál 10–12)
• Celková délka: 35–55 minut
• Strategie: vydej 2–3 singly 6–8 týdnů před albem
• Tracklist: začni silným openerem, kulminuj kolem 7–8 tracku, zakonči pamětně`
      },
      {
        title: "Zlatá pravidla pro tracklist",
        content: `Pořadí skladeb v albu nebo EP rozhoduje o celkovém zážitku. Použi drag & drop v detailu alba pro perfektní seřazení.

🎯 Pravidla pro skvělý tracklist:
1. Track 1: Silný, energický, okamžitý hook — zanech první dojem
2. Track 2–3: Udržuj energii, lehce posuň styl
3. Střed alba: Prostorné, atmosferické nebo osobnější skladby
4. Předposlední track: Emocionální vrchol nebo nejsilnější balada
5. Poslední track: Pamětný konec — může být experimentálnější nebo tichý

💡 Testuj tracklist jako playlist a poslouchej v jednom sezení. Kde ztrácíš pozornost — tam uprav pořadí.`
      }
    ]
  },
  {
    id: "metadata",
    icon: Music,
    color: "text-amber-400",
    bg: "bg-amber-400/10",
    title: "Metadata — proč na nich záleží",
    subsections: [
      {
        title: "BPM a tónina",
        content: `BPM (tempo) a tónina jsou klíčová metadata pro DJe, sync licensing a tvou vlastní práci v DAW.

Jak využít v archivu:
• Vyhledávej skladby se stejným BPM pro vytvoření plynulého setlistu
• Tóniny v kvintvém kruhu (C→G→D…) přirozeně splývají dohromady
• Harmonic mixing: mixuj jen tóniny, které jsou vzdáleny o 1 krok v Camelot wheelu

🎵 Camelot wheel zjednodušeně:
• Am → Em → Bm: postupné zvyšování energie
• C Major → G Major → D Major: světlý, povznášející feel
• Dm → Am → Em: melancholický, introspektivní`
      },
      {
        title: "Žánrové tagy — jak tagovat chytře",
        content: `Správné žánrové tagování ti pomůže rychle filtrovat materiál a napsat přesný pitch pro playlistery a blogery.

Doporučená strategie:
• Použij max 2–3 žánry na skladbu (primární + sekundární)
• Buď specifický: místo "Electronic" zkus "Melodic Techno" nebo "Ambient House"
• Žánrový tag ovlivňuje, komu Spotify tvou hudbu doporučí

✅ Dobrý příklad: House, Deep House
❌ Špatný příklad: Electronic, Music, Beats`
      },
      {
        title: "Texty v archivu",
        content: `Uložení textů přímo ke skladbě ti umožní:
• Rychle připravit materiál pro tiskové zprávy
• Submittovat texty na Genius nebo MusixMatch
• Mít zálohu před zveřejněním (ochrana autorství — datum v archivu)

💡 Tip: Vždy ulož texty PŘED vydáním. Datum záznamu v archivu slouží jako doklad autorství.`
      }
    ]
  },
  {
    id: "distrokid",
    icon: Upload,
    color: "text-violet-400",
    bg: "bg-violet-400/10",
    title: "Vydávání na DistroKid a Spotify",
    subsections: [
      {
        title: "Příprava před uploadem na DistroKid",
        content: `Než jdeš na DistroKid, měj vše připravené v archivu:

Checklist:
☐ Finální WAV soubor (24-bit, 44.1kHz nebo 48kHz)
☐ Cover art 3000×3000px, JPG nebo PNG, bez textu v rozích
☐ Přesné názvy tracků (shodují se s archivátorovými záznamy)
☐ ISRC kódy (DistroKid generuje automaticky)
☐ Datum vydání — naplánuj alespoň 3–5 pracovních dní dopředu
☐ Zvolení "splits" pokud máš spoluautory

⚠️ Pozor: Jednou odeslané ISRC kódy nelze změnit. Zkontroluj název tracku třikrát.`
      },
      {
        title: "Spotify for Artists — první kroky",
        content: `Po vydání přes DistroKid si přihlásuj Spotify for Artists (artists.spotify.com).

Co udělat okamžitě:
1. Verifikuj svůj profil (modrý fajfčík)
2. Nastav profilový obrázek a bio
3. Vyzvedni si PITCH pro editorial playlisty — musí se podat alespoň 7 dní před vydáním!

Jak pitchovat:
• Zvol 1 skladbu z nadcházejícího releasu
• Vyplň žánr, náladu a popis (kde ses inspiroval, story za hudbou)
• Buď konkrétní: "Ambient techno s vlivem Jon Hopkinse, nahráno živě v analogovém studiu"`
      },
      {
        title: "Jak Spotify algoritmus funguje",
        content: `Spotify používá tři hlavní zdroje doporučení:

1. Editorial playlisty — kurátoři Spotify (pitch nutný)
2. Algorithmic playlisty — Discover Weekly, Release Radar, Radio (reagují na save rate a stream completion)
3. Listener playlists — ostatní uživatelé přidají tvou hudbu

Co ovlivňuje algoritmus:
• Save rate (kolik lidí si uloží skladbu do knihovny) — klíčový signál
• Stream completion — skladba přehraná do konce > 30s
• Playlist adds od uživatelů
• Follower engagement (lidé, co tě sledují na Spotify)

🎯 Cíl prvních 48h: co nejvíc saves od skutečných fanoušků (ne boti!)`
      },
      {
        title: "Playlist pitching — krok za krokem",
        content: `Kromě Spotify editorial existují stovky nezávislých kurátorů.

Kde hledat:
• SubmitHub.com — platforma pro posílání hudby bloggerům a kurátorům
• Groover.co — garantovaná zpětná vazba od kurátorů
• Soundplate.com — seznam Spotify kurátorů s kontakty

Jak napsat pitch email:
1. Jeden odstavec — kdo jsi a co vydáváš
2. Jeden odstavec — proč jejich playlist a jaká je story za hudbou
3. Odkaz na Spotify + privátní SoundCloud/DistroKid link
4. Žádné přílohy — pouze linky

✅ Tip: Pitchuj 20–30 kurátorů 2 týdny před vydáním.`
      }
    ]
  },
  {
    id: "playlists-tips",
    icon: ListMusic,
    color: "text-emerald-400",
    bg: "bg-emerald-400/10",
    title: "Jak pracovat s Playlisty v archivu",
    subsections: [
      {
        title: "Playlisty pro plánování vystoupení",
        content: `Playlisty v archivu nejsou Spotify playlisty — jsou to tvoje interní sestavy pro organizaci.

Doporučená použití:
• "Setlist — Klub 300 lidí" — enegretická sada pro taneční floor
• "Setlist — Festival" — delší, variabilnější s prostorem pro improvizaci
• "Vydání Q1 2025" — skladby plánované k vydání v prvním čtvrtletí
• "Možné album" — kandidáti pro příští album
• "Vyřazeno" — hotové skladby, které se nevejdou nikam jinam

💡 Díky drag & drop seřazení snadno otestuješ různé pořadí skladeb před rozhodnutím.`
      },
      {
        title: "Harmonic setlist — technika",
        content: `Při plánování setlistu pro DJ set nebo live show použi tóniny z archivu pro plynulé přechody.

Postup:
1. Sestav playlist kandidátů
2. Na detailu každé skladby zkontroluj tóninu
3. Seřaď skladby tak, aby sousední tóniny seděly harmonicky
4. Energie: začni středně, eskaluj do vrcholu, pak postupně sestupuj

🎵 Harmonicky kompatibilní tóniny:
• Stejná tónina: vždy funguje
• Paralelní (Am / C Major): bezpečný přechod
• Dominantní (Am → Em): zvýšení energie
• Subdominantní (Am → Dm): snížení napětí`
      }
    ]
  },
  {
    id: "golden-rules",
    icon: Star,
    color: "text-yellow-400",
    bg: "bg-yellow-400/10",
    title: "Zlatá pravidla hudebního archivu",
    subsections: [
      {
        title: "10 pravidel pro profesionální organizaci",
        content: `1. 🎯 Nahrávej VŠECHNO — i demoverze a skici. Budoucí ty poděkuje.
2. 📝 Vyplňuj metadata ihned po nahrání, ne "pak".
3. 🗂️ Každou novou nahrávku přiřaď buď jako singl nebo do alba — nikdy nenechávej "neutříděné".
4. 🔊 Vždy uložuj audio soubor — ne jen metadata.
5. 🎼 Zkontroluj BPM a tóninu ručně — automatická detekce není 100%.
6. 📅 Používej Časovou osu pro přehled vývoje — pomáhá vidět vzorce v tvorbě.
7. 🎭 Vytvoř alespoň 1 playlist před každým vystoupením — 48h předem.
8. 💾 Zálohuj pravidelně — archiv je záloha, ale originály drž i lokálně.
9. 🤝 Používej "split" metadata pro kolaborace — zapiš si spoluautory do poznámek.
10. 🚀 Vydávej pravidelně — lepší nedokonalé vydání než dokonalá výmluva.`
      },
      {
        title: "Nejčastější chyby hudebníků",
        content: `❌ Vydávání bez plánu — rozhodnutí "vydám to zítra" bez pitche, bez promo
✅ Naplánuj release 4–6 týdnů dopředu s konkrétními kroky

❌ Ignorování metadat — název tracku "Track 01 final FINAL v3"
✅ Pojmenuj soubory hned správně: "Jméno Umělce - Název Skladby"

❌ Vydávání příliš mnoho najednou — 3 singly ve stejný týden
✅ Jeden release = jeden moment pozornosti. Rozestup minimálně 3 týdny.

❌ Žádná promotion po vydání — nahrál, zapomněl
✅ Prvních 7 dní po vydání je nejdůležitějších — sdílej denně

❌ Zanedbání cover artu — rozmazaný obrázek z telefonu
✅ Cover art je první dojem. Investuj do grafika nebo nauč se Canva/Figma.`
      },
      {
        title: "Doporučené nástroje vedle archivu",
        content: `🎛️ Produkce:
• Ableton Live / FL Studio / Logic Pro — DAW
• iZotope Ozone — mastering
• Splice — sample library

📢 Distribuce a marketing:
• DistroKid — distribuce (neomezené releasy za roční poplatek)
• Submithub — pitching bloggerům a kurátorům
• Groover — garantovaná zpětná vazba
• Canva — cover art

📊 Analýza:
• Spotify for Artists — streaming data
• Chartmetric — pokročilá analýza růstu
• Soundcharts — sledování playlistů

💬 Komunita:
• Reddit r/WeAreTheMusicMakers
• Discord servery pro tvůj žánr`
      }
    ]
  },
  {
    id: "workflow",
    icon: Zap,
    color: "text-orange-400",
    bg: "bg-orange-400/10",
    title: "Doporučený workflow od nápadu k vydání",
    subsections: [
      {
        title: "Fáze 1: Tvorba (Den 1–X)",
        content: `• Nahraj demo nebo skicu do archivu okamžitě — i nedokončenou
• Nastav BPM a tóninu — pomůže při budoucí produkci
• Přidej do playlistu "Nápady / Demo" pro přehled
• Pracuj na více skladbách paralelně — kreativita se střídá`
      },
      {
        title: "Fáze 2: Produkce a mixing (Den X–Y)",
        content: `• Aktualizuj audio soubor v archivu po každé větší verzi
• Sleduj BPM — ujisti se, že sedí s ostatními plánovanými tracky
• Přidej finální texty do archivu (ochrana autorství)
• Zařaď skladbu do alba nebo označ jako singl`
      },
      {
        title: "Fáze 3: Pre-release (6 týdnů před)",
        content: `• Finalizuj tracklist pomocí playlistů — testuj pořadí
• Pošli na mastering
• Připrav cover art (3000×3000px)
• Upload na DistroKid, nastav datum vydání
• Podej pitch na Spotify editorial (přes Spotify for Artists)
• Rozesli pitch kurátorům přes SubmitHub / Groover`
      },
      {
        title: "Fáze 4: Release den a po vydání",
        content: `• Sdílej na všech platformách v den vydání
• Odpovídej na komentáře a reakce (algoritmus sleduje engagement)
• Sleduj data v Spotify for Artists — save rate, completion rate
• Pitchuj dál nezávislým kurátorům 1–2 týdny po vydání
• Přidej vydanou verzi na Spotify do svého vlastního playlistu
• Po 4 týdnech zhodnoť výsledky a naplánuj další release`
      }
    ]
  }
];

function highlight(text, query) {
  if (!query) return text;
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase()
      ? <mark key={i} className="bg-primary/30 text-foreground rounded px-0.5">{part}</mark>
      : part
  );
}

function Section({ section, query, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  const Icon = section.icon;

  const matchingSubs = useMemo(() => {
    if (!query) return section.subsections;
    return section.subsections.filter(s =>
      s.title.toLowerCase().includes(query.toLowerCase()) ||
      s.content.toLowerCase().includes(query.toLowerCase())
    );
  }, [section, query]);

  if (query && matchingSubs.length === 0) return null;

  return (
    <div className="border border-border/40 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-4 px-5 py-4 bg-card/40 hover:bg-card/70 transition-colors text-left"
      >
        <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0", section.bg)}>
          <Icon className={cn("w-5 h-5", section.color)} />
        </div>
        <span className="flex-1 font-semibold text-base">{highlight(section.title, query)}</span>
        {open ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="divide-y divide-border/20">
          {matchingSubs.map((sub, i) => (
            <Subsection key={i} sub={sub} query={query} />
          ))}
        </div>
      )}
    </div>
  );
}

function Subsection({ sub, query }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-card/20">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-3 px-6 py-3 hover:bg-muted/30 transition-colors text-left"
      >
        <span className="flex-1 text-sm font-medium">{highlight(sub.title, query)}</span>
        {open ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
      </button>
      {open && (
        <div className="px-6 pb-5">
          <div className="text-sm text-foreground/80 leading-relaxed whitespace-pre-line">
            {highlight(sub.content, query)}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Documentation() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const debounceRef = useState(null);

  function handleSearch(val) {
    setSearch(val);
    clearTimeout(debounceRef[0]);
    debounceRef[0] = setTimeout(() => setDebouncedSearch(val), 250);
  }

  const hasQuery = debouncedSearch.trim().length > 0;

  const visibleSections = useMemo(() => {
    if (!hasQuery) return SECTIONS;
    return SECTIONS.filter(s =>
      s.title.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      s.subsections.some(sub =>
        sub.title.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        sub.content.toLowerCase().includes(debouncedSearch.toLowerCase())
      )
    );
  }, [debouncedSearch, hasQuery]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <BookOpen className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Dokumentace</h1>
        </div>
        <p className="text-sm text-muted-foreground">Manuál, tipy a zlatá pravidla pro hudebníky</p>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Hledat v dokumentaci..."
          className="pl-10 bg-card/30 border-border/50"
          value={search}
          onChange={e => handleSearch(e.target.value)}
        />
      </div>

      {/* Sections */}
      <div className="space-y-3">
        {visibleSections.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Search className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="text-sm">Žádné výsledky pro „{debouncedSearch}"</p>
          </div>
        ) : (
          visibleSections.map(section => (
            <Section
              key={section.id}
              section={section}
              query={debouncedSearch}
              defaultOpen={hasQuery}
            />
          ))
        )}
      </div>
    </div>
  );
}