// Métadonnées des 114 sourates : noms arabes, translittérations anglaises
// usuelles, noms français usuels et nombre de versets (comptage standard,
// total 6236). Sert à la recherche locale et à l'index des sourates,
// sans appel réseau.
export interface SurahMeta {
  number: number;
  nameAr: string;
  nameEn: string; // translittération usuelle
  nameFr: string;
  ayahs: number;
  firstAyah: number; // numéro global du premier verset (1..6236)
  revelation: "meccan" | "medinan";
  startPage: number; // première page dans le mushaf de Médine (604 pages)
  startJuz: number; // juz où commence la sourate (1..30)
}

// فهرس السور : pages de début du mushaf de Médine (604 pages), cohérentes
// avec les pages servies par AlQuran Cloud dans quran.ts. Classification
// مكية / مدنية selon la classification reconnue majoritaire (86 mecquoises,
// 28 médinoises, comme les métadonnées AlQuran Cloud) ; quelques sourates
// font l'objet d'avis divergents chez les savants (par exemple Ar-Ra'd,
// Al-Hajj, Ar-Rahman, Al-Insan, Al-Bayyinah, Az-Zalzalah), l'index affiche
// l'avis majoritaire et le signale honnêtement.
const START_PAGES = [1, 2, 50, 77, 106, 128, 151, 177, 187, 208, 221, 235, 249, 255, 262, 267, 282, 293, 305, 312, 322, 332, 342, 350, 359, 367, 377, 385, 396, 404, 411, 415, 418, 428, 434, 440, 446, 453, 458, 467, 477, 483, 489, 496, 499, 502, 507, 511, 515, 518, 520, 523, 526, 528, 531, 534, 537, 542, 545, 549, 551, 553, 554, 556, 558, 560, 562, 564, 566, 568, 570, 572, 574, 575, 577, 578, 580, 582, 583, 585, 586, 587, 587, 589, 590, 591, 591, 592, 593, 594, 595, 595, 596, 596, 597, 597, 598, 598, 599, 599, 600, 600, 601, 601, 601, 602, 602, 602, 603, 603, 603, 604, 604, 604];
const MEDINAN = new Set([2, 3, 4, 5, 8, 9, 13, 22, 24, 33, 47, 48, 49, 55, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 76, 98, 99, 110]);
const START_JUZ = [1, 1, 3, 4, 6, 7, 8, 9, 10, 11, 11, 12, 13, 13, 14, 14, 15, 15, 16, 16, 17, 17, 18, 18, 18, 19, 19, 20, 20, 21, 21, 21, 21, 22, 22, 22, 23, 23, 23, 24, 24, 25, 25, 25, 25, 26, 26, 26, 26, 26, 26, 27, 27, 27, 27, 27, 27, 28, 28, 28, 28, 28, 28, 28, 28, 28, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 29, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];

const RAW: [string, string, string, number][] = [
  ["الفاتحة", "Al-Fatiha", "L'Ouverture", 7],
  ["البقرة", "Al-Baqarah", "La Vache", 286],
  ["آل عمران", "Aal-e-Imran", "La Famille d'Imran", 200],
  ["النساء", "An-Nisa", "Les Femmes", 176],
  ["المائدة", "Al-Ma'idah", "La Table servie", 120],
  ["الأنعام", "Al-An'am", "Les Bestiaux", 165],
  ["الأعراف", "Al-A'raf", "Les Hauteurs", 206],
  ["الأنفال", "Al-Anfal", "Le Butin", 75],
  ["التوبة", "At-Tawbah", "Le Repentir", 129],
  ["يونس", "Yunus", "Jonas", 109],
  ["هود", "Hud", "Houd", 123],
  ["يوسف", "Yusuf", "Joseph", 111],
  ["الرعد", "Ar-Ra'd", "Le Tonnerre", 43],
  ["إبراهيم", "Ibrahim", "Abraham", 52],
  ["الحجر", "Al-Hijr", "Al-Hijr", 99],
  ["النحل", "An-Nahl", "Les Abeilles", 128],
  ["الإسراء", "Al-Isra", "Le Voyage nocturne", 111],
  ["الكهف", "Al-Kahf", "La Caverne", 110],
  ["مريم", "Maryam", "Marie", 98],
  ["طه", "Ta-Ha", "Ta-Ha", 135],
  ["الأنبياء", "Al-Anbiya", "Les Prophètes", 112],
  ["الحج", "Al-Hajj", "Le Pèlerinage", 78],
  ["المؤمنون", "Al-Mu'minun", "Les Croyants", 118],
  ["النور", "An-Nur", "La Lumière", 64],
  ["الفرقان", "Al-Furqan", "Le Discernement", 77],
  ["الشعراء", "Ash-Shu'ara", "Les Poètes", 227],
  ["النمل", "An-Naml", "Les Fourmis", 93],
  ["القصص", "Al-Qasas", "Le Récit", 88],
  ["العنكبوت", "Al-Ankabut", "L'Araignée", 69],
  ["الروم", "Ar-Rum", "Les Romains", 60],
  ["لقمان", "Luqman", "Luqman", 34],
  ["السجدة", "As-Sajdah", "La Prosternation", 30],
  ["الأحزاب", "Al-Ahzab", "Les Coalisés", 73],
  ["سبأ", "Saba", "Saba", 54],
  ["فاطر", "Fatir", "Le Créateur", 45],
  ["يس", "Ya-Sin", "Ya-Sin", 83],
  ["الصافات", "As-Saffat", "Les Rangées", 182],
  ["ص", "Sad", "Sad", 88],
  ["الزمر", "Az-Zumar", "Les Groupes", 75],
  ["غافر", "Ghafir", "Le Pardonneur", 85],
  ["فصلت", "Fussilat", "Les Versets détaillés", 54],
  ["الشورى", "Ash-Shura", "La Consultation", 53],
  ["الزخرف", "Az-Zukhruf", "L'Ornement", 89],
  ["الدخان", "Ad-Dukhan", "La Fumée", 59],
  ["الجاثية", "Al-Jathiyah", "L'Agenouillée", 37],
  ["الأحقاف", "Al-Ahqaf", "Les Dunes", 35],
  ["محمد", "Muhammad", "Muhammad", 38],
  ["الفتح", "Al-Fath", "La Victoire éclatante", 29],
  ["الحجرات", "Al-Hujurat", "Les Appartements", 18],
  ["ق", "Qaf", "Qaf", 45],
  ["الذاريات", "Adh-Dhariyat", "Qui éparpillent", 60],
  ["الطور", "At-Tur", "Le Mont", 49],
  ["النجم", "An-Najm", "L'Étoile", 62],
  ["القمر", "Al-Qamar", "La Lune", 55],
  ["الرحمن", "Ar-Rahman", "Le Tout Miséricordieux", 78],
  ["الواقعة", "Al-Waqi'ah", "L'Événement", 96],
  ["الحديد", "Al-Hadid", "Le Fer", 29],
  ["المجادلة", "Al-Mujadila", "La Discussion", 22],
  ["الحشر", "Al-Hashr", "L'Exode", 24],
  ["الممتحنة", "Al-Mumtahanah", "L'Éprouvée", 13],
  ["الصف", "As-Saff", "Le Rang", 14],
  ["الجمعة", "Al-Jumu'ah", "Le Vendredi", 11],
  ["المنافقون", "Al-Munafiqun", "Les Hypocrites", 11],
  ["التغابن", "At-Taghabun", "La Grande Perte", 18],
  ["الطلاق", "At-Talaq", "Le Divorce", 12],
  ["التحريم", "At-Tahrim", "L'Interdiction", 12],
  ["الملك", "Al-Mulk", "La Royauté", 30],
  ["القلم", "Al-Qalam", "La Plume", 52],
  ["الحاقة", "Al-Haqqah", "Celle qui montre la vérité", 52],
  ["المعارج", "Al-Ma'arij", "Les Voies d'ascension", 44],
  ["نوح", "Nuh", "Noé", 28],
  ["الجن", "Al-Jinn", "Les Djinns", 28],
  ["المزمل", "Al-Muzzammil", "L'Enveloppé", 20],
  ["المدثر", "Al-Muddaththir", "Le Revêtu d'un manteau", 56],
  ["القيامة", "Al-Qiyamah", "La Résurrection", 40],
  ["الإنسان", "Al-Insan", "L'Homme", 31],
  ["المرسلات", "Al-Mursalat", "Les Envoyés", 50],
  ["النبأ", "An-Naba", "La Nouvelle", 40],
  ["النازعات", "An-Nazi'at", "Ceux qui arrachent", 46],
  ["عبس", "Abasa", "Il s'est renfrogné", 42],
  ["التكوير", "At-Takwir", "L'Obscurcissement", 29],
  ["الانفطار", "Al-Infitar", "La Rupture", 19],
  ["المطففين", "Al-Mutaffifin", "Les Fraudeurs", 36],
  ["الانشقاق", "Al-Inshiqaq", "La Déchirure", 25],
  ["البروج", "Al-Buruj", "Les Constellations", 22],
  ["الطارق", "At-Tariq", "L'Astre nocturne", 17],
  ["الأعلى", "Al-A'la", "Le Très-Haut", 19],
  ["الغاشية", "Al-Ghashiyah", "L'Enveloppante", 26],
  ["الفجر", "Al-Fajr", "L'Aube", 30],
  ["البلد", "Al-Balad", "La Cité", 20],
  ["الشمس", "Ash-Shams", "Le Soleil", 15],
  ["الليل", "Al-Layl", "La Nuit", 21],
  ["الضحى", "Ad-Duha", "Le Jour montant", 11],
  ["الشرح", "Ash-Sharh", "L'Ouverture", 8],
  ["التين", "At-Tin", "Le Figuier", 8],
  ["العلق", "Al-Alaq", "L'Adhérence", 19],
  ["القدر", "Al-Qadr", "La Destinée", 5],
  ["البينة", "Al-Bayyinah", "La Preuve", 8],
  ["الزلزلة", "Az-Zalzalah", "Le Séisme", 8],
  ["العاديات", "Al-Adiyat", "Les Coursiers", 11],
  ["القارعة", "Al-Qari'ah", "Le Fracas", 11],
  ["التكاثر", "At-Takathur", "La Course aux richesses", 8],
  ["العصر", "Al-Asr", "Le Temps", 3],
  ["الهمزة", "Al-Humazah", "Le Calomniateur", 9],
  ["الفيل", "Al-Fil", "L'Éléphant", 5],
  ["قريش", "Quraysh", "Quraysh", 4],
  ["الماعون", "Al-Ma'un", "L'Ustensile", 7],
  ["الكوثر", "Al-Kawthar", "L'Abondance", 3],
  ["الكافرون", "Al-Kafirun", "Les Infidèles", 6],
  ["النصر", "An-Nasr", "Le Secours", 3],
  ["المسد", "Al-Masad", "Les Fibres", 5],
  ["الإخلاص", "Al-Ikhlas", "Le Monothéisme pur", 4],
  ["الفلق", "Al-Falaq", "L'Aube naissante", 5],
  ["الناس", "An-Nas", "Les Hommes", 6],
];

let running = 1;
export const SURAHS: SurahMeta[] = RAW.map(([nameAr, nameEn, nameFr, ayahs], i) => {
  const meta: SurahMeta = {
    number: i + 1,
    nameAr,
    nameEn,
    nameFr,
    ayahs,
    firstAyah: running,
    revelation: MEDINAN.has(i + 1) ? "medinan" : "meccan",
    startPage: START_PAGES[i],
    startJuz: START_JUZ[i],
  };
  running += ayahs;
  return meta;
});

export const TOTAL_AYAHS = running - 1; // 6236

export function surahMeta(n: number): SurahMeta | undefined {
  return SURAHS[n - 1];
}

/** Numéro global (1..6236) d'un verset sourate:verset, ou null si invalide. */
export function globalAyahNumber(surah: number, ayah: number): number | null {
  const meta = surahMeta(surah);
  if (!meta || ayah < 1 || ayah > meta.ayahs) return null;
  return meta.firstAyah + ayah - 1;
}

/** Normalisation pour la recherche : minuscules, sans accents ni ponctuation,
 * arabe sans voyelles ni tatwil, variantes de hamza/alif unifiées. */
export function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/['’`\-_.,:;()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface SearchHit {
  surah: number;
  ayah: number | null; // null = sourate entière
}

/** Chiffres arabes orientaux (saisie clavier arabe) convertis en chiffres
 * occidentaux, seuls utilisés dans Rifq : l'entrée les accepte, l'affichage
 * reste toujours en 1234567890. */
export function normalizeDigits(s: string): string {
  return s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => {
    const code = ch.charCodeAt(0);
    const base = code >= 0x06f0 ? 0x06f0 : 0x0660;
    return String(code - base);
  });
}

const SEARCH_STOPWORDS = new Set([
  "sourate", "sourates", "surah", "surat", "sura", "سورة", "السورة", "سوره", "السوره",
]);

function matchSurahs(nq: string): { surah: number; score: number }[] {
  if (!nq) return [];
  const compact = nq.replace(/\s+/g, "");
  const hits: { surah: number; score: number }[] = [];
  for (const meta of SURAHS) {
    const names = [meta.nameAr, meta.nameEn, meta.nameFr].map(normalizeSearch);
    // Aussi sans l'article « al- / an- / ash-… » pour « kahf », « baqara »…
    const bare = names.map((n) => n.replace(/^(al|an|ar|as|ash|at|adh|az) /, ""));
    let score = -1;
    for (const name of [...names, ...bare]) {
      // Comparaison compacte sans espaces : « yasin » trouve « Ya-Sin »,
      // « taha » trouve « Ta-Ha », « alkahf » trouve « Al-Kahf ».
      const nameCompact = name.replace(/\s+/g, "");
      if (name === nq || nameCompact === compact) score = Math.max(score, 3);
      else if (name.startsWith(nq) || nameCompact.startsWith(compact)) score = Math.max(score, 2);
      else if (name.includes(nq) || nameCompact.includes(compact)) score = Math.max(score, 1);
    }
    if (score >= 0) hits.push({ surah: meta.number, score });
  }
  hits.sort((a, b) => b.score - a.score || a.surah - b.surah);
  return hits;
}

/** Recherche locale : « 2:255 », « 2 255 », numéro de sourate, nom en
 * arabe / français / anglais / translittération (partiel accepté,
 * « yasin », « sourate kahf »), ou nom suivi du verset (« kahf 10 »).
 * Les chiffres orientaux en entrée sont convertis en occidentaux. */
export function searchQuran(query: string, limit = 12): SearchHit[] {
  const q = normalizeDigits(query).trim();
  if (!q) return [];
  const ref = q.match(/^(\d{1,3})\s*[:\s]\s*(\d{1,3})$/);
  if (ref) {
    const surah = Number(ref[1]);
    const ayah = Number(ref[2]);
    if (globalAyahNumber(surah, ayah)) return [{ surah, ayah }];
    return [];
  }
  if (/^\d{1,3}$/.test(q)) {
    const n = Number(q);
    if (n >= 1 && n <= 114) return [{ surah: n, ayah: null }];
    return [];
  }
  const tokens = normalizeSearch(q).split(" ").filter((tok) => tok && !SEARCH_STOPWORDS.has(tok));
  if (!tokens.length) return [];
  // « kahf 10 » / « sourate kahf 10 » : dernier nombre = verset.
  const last = tokens[tokens.length - 1];
  if (tokens.length > 1 && /^\d{1,3}$/.test(last)) {
    const ayah = Number(last);
    const nameHits = matchSurahs(tokens.slice(0, -1).join(" "));
    const exact = nameHits.filter((h) => h.score >= 2 && globalAyahNumber(h.surah, ayah));
    if (exact.length) return exact.slice(0, limit).map((h) => ({ surah: h.surah, ayah }));
  }
  return matchSurahs(tokens.join(" ")).slice(0, limit).map((h) => ({ surah: h.surah, ayah: null }));
}
