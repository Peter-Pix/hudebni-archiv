// Pre-prepared song structure templates for the lyric studio.
// Each template is an ordered list of section types (see SECTION_TYPES).

export const SONG_TEMPLATES = [
  {
    id: "rap-classic",
    name: "Klasický rap",
    description: "Intro · 2 sloky · refrén · bridge · outro",
    sections: ["Intro", "Sloka", "Refrén", "Sloka", "Refrén", "Bridge", "Refrén", "Outro"],
  },
  {
    id: "hook-first",
    name: "Hook na první",
    description: "Refrén hned na začátek, pro rap a trap",
    sections: ["Refrén", "Sloka", "Refrén", "Sloka", "Refrén"],
  },
  {
    id: "short",
    name: "Krátká píseň",
    description: "Dvě sloky a dva refrény",
    sections: ["Sloka", "Refrén", "Sloka", "Refrén"],
  },
  {
    id: "pop",
    name: "Pop",
    description: "Pre-chorus, bridge a plná stavba",
    sections: ["Intro", "Sloka", "Pre-chorus", "Refrén", "Sloka", "Pre-chorus", "Refrén", "Bridge", "Refrén", "Outro"],
  },
  {
    id: "cypher",
    name: "Cypher / 3 sloky",
    description: "Tři sloky za sebou, bez refrénu",
    sections: ["Sloka", "Sloka", "Sloka"],
  },
  {
    id: "free",
    name: "Volný text",
    description: "Jedna sloka, piš bez struktury",
    sections: ["Sloka"],
  },
];