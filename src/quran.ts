// Coran complet en 60 hizb (الأحزاب الستون).
// Sources reconnues, aucune donnée inventée :
// - Texte arabe uthmani : édition « quran-uthmani » servie par AlQuran Cloud
//   (Islamic Network), texte du Tanzil Project / King Fahd Complex.
//   Découpage en 240 quarts de hizb (rubʿ al-hizb) : 4 quarts = 1 hizb.
// - Traduction française + notes explicatives : QuranEnc.com, clé
//   « french_montada » (traduction révisée, libre de réutilisation sans
//   modification, avec mention de la source et de la version).
// - Traduction anglaise + notes explicatives : QuranEnc.com, clé
//   « english_saheeh » (Saheeh International, mêmes conditions).
// - Tafsir arabe : « ar.muyassar », التفسير الميسر du King Fahd Complex,
//   servi par AlQuran Cloud.
// Il n'existe pas, à notre connaissance, de tafsir complet FR/EN libre de
// droits pour les 6236 versets : l'application affiche donc les traductions
// FR/EN complètes avec leurs notes explicatives officielles, plus le tafsir
// arabe al-Muyassar, sans inventer d'explication.
export type QuranAyah = {
  number: number; // numéro global 1..6236
  surah: number;
  surahNameAr: string;
  surahNameEn: string;
  ayahInSurah: number;
  text: string;
  hizbQuarter: number;
  juz: number;
  page: number;
};
export type VerseDetail = {
  fr: string;
  frFootnotes: string;
  en: string;
  enFootnotes: string;
  tafsirAr: string;
};

const CACHE_PREFIX = "rifq-quran-hizb-";
const DETAIL_PREFIX = "rifq-quran-verse-v2-";
const PAGE_PREFIX = "rifq-quran-page-";
export const TOTAL_PAGES = 604; // pages du mushaf de Médine

function cacheGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function cacheSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Cache plein : la lecture reste possible en ligne.
  }
}

async function fetchJson(url: string): Promise<any> {
  // AlQuran Cloud et QuranEnc envoient Access-Control-Allow-Origin: *
  // (vérifié le 27/12/2026, y compris avec Origin: null) : le fetch doit
  // donc marcher depuis un fichier local ouvert dans un vrai navigateur.
  // Mode CORS explicite, sans cookies, et un réessai en cas d'échec
  // réseau transitoire. Si l'aperçu intégré d'une application bloque
  // tout accès externe, aucun fetch ne peut passer : l'interface le dit.
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        mode: "cors",
        credentials: "omit",
        cache: attempt === 0 ? "default" : "reload",
      });
      if (!response.ok) throw new Error("QURAN_API_UNAVAILABLE");
      return await response.json();
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("QURAN_API_UNAVAILABLE");
}

/** Charge un hizb complet (1..60) : 4 quarts de hizb de l'édition uthmani. */
export async function fetchHizb(hizb: number): Promise<QuranAyah[]> {
  if (hizb < 1 || hizb > 60) throw new Error("HIZB_RANGE");
  const cached = cacheGet(CACHE_PREFIX + hizb);
  if (cached) {
    try {
      const parsed = JSON.parse(cached) as QuranAyah[];
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch {
      // cache illisible : on recharge
    }
  }
  const quarters = [1, 2, 3, 4].map((i) => (hizb - 1) * 4 + i);
  const ayahs: QuranAyah[] = [];
  for (const quarter of quarters) {
    const json = await fetchJson(
      `https://api.alquran.cloud/v1/hizbQuarter/${quarter}/quran-uthmani`,
    );
    const list = json?.data?.ayahs;
    if (!Array.isArray(list) || !list.length) throw new Error("QURAN_DATA_INVALID");
    for (const a of list) {
      ayahs.push({
        number: a.number,
        surah: a.surah?.number,
        surahNameAr: a.surah?.name ?? "",
        surahNameEn: a.surah?.englishName ?? "",
        ayahInSurah: a.numberInSurah,
        text: a.text,
        hizbQuarter: a.hizbQuarter,
        juz: a.juz,
        page: a.page,
      });
    }
  }
  ayahs.sort((a, b) => a.number - b.number);
  cacheSet(CACHE_PREFIX + hizb, JSON.stringify(ayahs));
  return ayahs;
}

async function quranEncVerse(key: string, surah: number, ayah: number) {
  const json = await fetchJson(
    `https://quranenc.com/api/v1/translation/aya/${key}/${surah}/${ayah}`,
  );
  const result = json?.result;
  if (!result) throw new Error("QURANENC_DATA_INVALID");
  return {
    translation: String(result.translation ?? ""),
    footnotes: String(result.footnotes ?? ""),
  };
}

/** Détail d'un verset au tap : traductions FR/EN + notes + tafsir arabe.
 * Chaque source est indépendante : si l'une échoue, les autres s'affichent
 * quand même, et l'interface signale l'échec partiel dans la langue
 * concernée avec un bouton Réessayer. On ne met en cache que si FR, EN et
 * le tafsir arabe sont tous présents et non vides, pour ne jamais figer
 * un détail incomplet. */
export async function fetchVerseDetail(
  surah: number,
  ayah: number,
): Promise<VerseDetail> {
  const cacheKey = `${DETAIL_PREFIX}${surah}:${ayah}`;
  const cached = cacheGet(cacheKey);
  if (cached) {
    try {
      const parsed = JSON.parse(cached) as VerseDetail;
      if (parsed.fr && parsed.en && parsed.tafsirAr) return parsed;
    } catch {
      // recharge ci-dessous
    }
  }
  const [frR, enR, tafsirR] = await Promise.allSettled([
    quranEncVerse("french_montada", surah, ayah),
    quranEncVerse("english_saheeh", surah, ayah),
    fetchJson(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/ar.muyassar`)
      .then((json) => String(json?.data?.text ?? "")),
  ]);
  const fr = frR.status === "fulfilled" ? frR.value : { translation: "", footnotes: "" };
  const en = enR.status === "fulfilled" ? enR.value : { translation: "", footnotes: "" };
  const detail: VerseDetail = {
    fr: fr.translation,
    frFootnotes: fr.footnotes,
    en: en.translation,
    enFootnotes: en.footnotes,
    tafsirAr: tafsirR.status === "fulfilled" ? tafsirR.value : "",
  };
  if (!detail.fr && !detail.en && !detail.tafsirAr) {
    throw new Error("VERSE_DETAIL_UNAVAILABLE");
  }
  if (detail.fr && detail.en && detail.tafsirAr) cacheSet(cacheKey, JSON.stringify(detail));
  return detail;
}

function mapAyah(a: any): QuranAyah {
  return {
    number: a.number,
    surah: a.surah?.number,
    surahNameAr: a.surah?.name ?? "",
    surahNameEn: a.surah?.englishName ?? "",
    ayahInSurah: a.numberInSurah,
    text: a.text,
    hizbQuarter: a.hizbQuarter,
    juz: a.juz,
    page: a.page,
  };
}

/** Charge une page du mushaf de Médine (1..604), texte uthmani. */
export async function fetchPage(page: number): Promise<QuranAyah[]> {
  if (page < 1 || page > TOTAL_PAGES) throw new Error("PAGE_RANGE");
  const cached = cacheGet(PAGE_PREFIX + page);
  if (cached) {
    try {
      const parsed = JSON.parse(cached) as QuranAyah[];
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch {
      // cache illisible : on recharge
    }
  }
  const json = await fetchJson(
    `https://api.alquran.cloud/v1/page/${page}/quran-uthmani`,
  );
  const list = json?.data?.ayahs;
  if (!Array.isArray(list) || !list.length) throw new Error("QURAN_DATA_INVALID");
  const ayahs = list.map(mapAyah).sort((x, y) => x.number - y.number);
  cacheSet(PAGE_PREFIX + page, JSON.stringify(ayahs));
  return ayahs;
}

/** Verset déjà en cache local pour une page connue, sans réseau.
 * Permet d'ouvrir la page d'abord (signets, index, reprise) sans exiger
 * un fetchAyah qui échouerait hors ligne alors que la page est là. */
export function cachedPageAyahs(page: number): QuranAyah[] | null {
  const cached = cacheGet(PAGE_PREFIX + page);
  if (!cached) return null;
  try {
    const parsed = JSON.parse(cached) as QuranAyah[];
    return Array.isArray(parsed) && parsed.length ? parsed : null;
  } catch {
    return null;
  }
}

/** Un verset précis (sourate:verset), texte uthmani, pour la navigation
 * directe depuis la recherche, les signets et la reprise de lecture. */
export async function fetchAyah(surah: number, ayah: number): Promise<QuranAyah> {
  const json = await fetchJson(
    `https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/quran-uthmani`,
  );
  const a = json?.data;
  if (!a?.number) throw new Error("QURAN_DATA_INVALID");
  return mapAyah(a);
}

/** Première page de mushaf d'un hizb (1..60), pour la grille des 60 hizb. */
export async function firstPageOfHizb(hizb: number): Promise<number> {
  const quarter = (hizb - 1) * 4 + 1;
  const json = await fetchJson(
    `https://api.alquran.cloud/v1/hizbQuarter/${quarter}/quran-uthmani`,
  );
  const first = json?.data?.ayahs?.[0];
  if (!first?.page) throw new Error("QURAN_DATA_INVALID");
  return first.page as number;
}

export const JUZ_NAMES_AR = [
  "الجزء الأول","الجزء الثاني","الجزء الثالث","الجزء الرابع","الجزء الخامس",
  "الجزء السادس","الجزء السابع","الجزء الثامن","الجزء التاسع","الجزء العاشر",
  "الجزء الحادي عشر","الجزء الثاني عشر","الجزء الثالث عشر","الجزء الرابع عشر","الجزء الخامس عشر",
  "الجزء السادس عشر","الجزء السابع عشر","الجزء الثامن عشر","الجزء التاسع عشر","الجزء العشرون",
  "الجزء الحادي والعشرون","الجزء الثاني والعشرون","الجزء الثالث والعشرون","الجزء الرابع والعشرون","الجزء الخامس والعشرون",
  "الجزء السادس والعشرون","الجزء السابع والعشرون","الجزء الثامن والعشرون","الجزء التاسع والعشرون","الجزء الثلاثون",
];

// Chiffres : occidentaux 1234567890 partout dans Rifq, même en mode arabe
// (demande explicite de Reda le 27 décembre 2026), jamais 1234567890.

export const QURAN_SOURCES = {
  arabic:
    "Texte arabe uthmani : Tanzil Project / King Fahd Complex, via AlQuran Cloud (alquran.cloud).",
  french:
    "Traduction française et notes : QuranEnc.com, « french_montada », réutilisation sans modification avec mention de la source.",
  english:
    "English translation and footnotes: QuranEnc.com, “english_saheeh” (Saheeh International), reused unchanged with source credit.",
  tafsir:
    "التفسير الميسر : King Fahd Complex, via AlQuran Cloud (édition ar.muyassar).",
};
