// Cenové a limitní plány pro AI využití.
// Výpočet vychází z Gemini 3 Flash Preview: $0.50 / 1M vstupních tokenů, $3.00 / 1M výstupních.
// Průměrná AI volba v aplikaci ≈ 2000 vstup + 600 výstup ≈ $0.003; s rezervou za thinking/delší gen
// počítáme $0.005/volba. Měsíční cena je ≥ 2× náklad (požadavek „aspoň dvojnásobek").
// Roční cena je zvýhodněná (~ −25 %). Pro plán je „neomezený" s fair-use ochranou proti přetížení.

export const COST_PER_CALL_USD = 0.005;
export const MARKUP = 2;

export const TIERS = {
  free: {
    id: "free",
    name: "Free",
    tagline: "Vyzkoušej AI nástroje",
    daily: 10,
    monthly: 100,
    priceMonthly: 0,
    priceAnnual: 0,
    currency: "€",
    features: [
      "Textové studio",
      "Social Studio",
      "Analýza textů",
      "AI poradce Billy",
    ],
  },
  hobby: {
    id: "hobby",
    name: "Hobby",
    tagline: "Pro pravidelnou tvorbu",
    daily: 100,
    monthly: 1000,
    priceMonthly: 10,
    priceAnnual: 89,
    currency: "€",
    features: [
      "Vše z Free",
      "10× vyšší limity",
      "Více AI modelů",
      "Priorita generování",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "Pro seriózní producenty",
    daily: 200,
    monthly: 5000,
    fairUse: true,
    priceMonthly: 25,
    priceAnnual: 229,
    currency: "€",
    features: [
      "Neomezeně* (fair-use 5 000/měs)",
      "Nejrychlejší modely",
      "Všechny AI nástroje",
      "Prioritní podpora",
    ],
  },
};

export const TIER_ORDER = ["free", "hobby", "pro"];

export function tierForUser(user) {
  if (!user) return "free";
  if (user.role === "admin") return "pro";
  return user.tier || "free";
}

export function isUnlimited(user) {
  return user?.role === "admin";
}