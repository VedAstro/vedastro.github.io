// Heuristic categorization of VedAstro Calculate methods by name keyword.
// The API exposes no topic taxonomy itself, so categories are derived here.

const RULES = [
  { category: "Dasa & Periods", keywords: ["dasa", "bhukti", "antara", "period"] },
  { category: "Yogas", keywords: ["yoga"] },
  { category: "Planets", keywords: ["planet", "graha", "retrograde", "combust", "conjunct", "aspect"] },
  { category: "Houses", keywords: ["house", "bhava"] },
  { category: "Nakshatra", keywords: ["nakshatra", "pada"] },
  { category: "Ashtakvarga", keywords: ["ashtak", "kaksha", "bindu"] },
  { category: "Transits (Gochara)", keywords: ["gochara", "transit"] },
  { category: "Charts", keywords: ["chart", "svg", "kundli", "vargas", "varga", "navamsa", "d1", "d9", "d10"] },
  { category: "Muhurtha & Timing", keywords: ["muhurtha", "auspicious", "timing", "electional"] },
  { category: "Numerology", keywords: ["numerology", "namenumber", "chaldean"] },
  { category: "Predictions & Horoscope", keywords: ["prediction", "horoscope", "life", "career", "wealth", "marriage"] },
  { category: "Match / Compatibility", keywords: ["match", "kuta", "compat"] },
  { category: "Panchang / Almanac", keywords: ["panchang", "tithi", "karana", "vaara", "almanac"] },
  { category: "Person & Profile", keywords: ["person", "profile", "defaultperson", "ownerid"] },
  { category: "Location & Geocoding", keywords: ["location", "geo", "timezone", "address"] },
  { category: "Machine Learning", keywords: ["machinelearning", "ncc", "knn", "birthtime"] },
  { category: "Astrology Data (agentic)", keywords: ["contextbased", "search"] },
];

export function categorize(methodName) {
  const lower = methodName.toLowerCase();
  for (const rule of RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) return rule.category;
  }
  return "Miscellaneous";
}

export function slugify(name) {
  return name.replace(/[^a-zA-Z0-9_-]/g, "-");
}
