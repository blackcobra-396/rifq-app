// Outils Coran ajoutés le 27 décembre 2026 à la demande de Reda :
// 1. Recherche rapide par nom (arabe/français/anglais/translittération)
//    ou référence sourate:verset, 100 % locale.
// 2. Signets et reprise de lecture, stockage local uniquement.
// 3. فهرس السور : index des 114 sourates.
// 4. Carte calendrier hégirien (voir hijri.ts).
// L'écoute audio du Coran a été retirée le 27 décembre 2026 à la
// demande de Reda (elle faisait buguer l'application sur son téléphone).
import { useMemo, useState } from "react";
import {
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  Search,
  Trash2,
} from "lucide-react";
import type { Lang, QuranBookmark, QuranLastRead } from "./types";
import { SURAHS, normalizeDigits, normalizeSearch, searchQuran, surahMeta } from "./surahs";
import { formatHijri, hijriOf, upcomingEvents } from "./hijri";

/** Vrai quand la page tourne depuis un fichier local / un aperçu intégré
 * (origine opaque) : certains aperçus bloquent tout accès réseau externe,
 * aucun code ne peut alors charger les pages du mushaf en streaming. */
export function isLocalFileContext(): boolean {
  try {
    return (
      window.location.protocol === "file:" ||
      window.location.protocol === "content:" ||
      window.location.origin === "null"
    );
  } catch {
    return false;
  }
}

const L = {
  verse: { fr: "Verset", en: "Verse", ar: "الآية" },
  search: { fr: "Rechercher une sourate ou un verset", en: "Search a surah or a verse", ar: "البحث عن سورة أو آية" },
  searchHint: {
    fr: "Exemples : Kahf, La Caverne, الكهف, 18, ou 2:255 pour un verset précis.",
    en: "Examples: Kahf, The Cave, الكهف, 18, or 2:255 for a specific verse.",
    ar: "أمثلة: الكهف، Kahf، 18، أو 2:255 لآية محددة.",
  },
  noResult: { fr: "Aucun résultat. Essaie un autre nom ou une référence comme 2:255.", en: "No result. Try another name or a reference like 2:255.", ar: "لا نتائج. جرّب اسماً آخر أو مرجعاً مثل 2:255." },
  bookmarks: { fr: "Mes signets", en: "My bookmarks", ar: "علاماتي" },
  noBookmark: {
    fr: "Aucun signet pour l'instant. Touche un verset dans le mushaf puis « Signet » pour le garder ici.",
    en: "No bookmark yet. Tap a verse in the mushaf then “Bookmark” to keep it here.",
    ar: "لا علامات بعد. اضغط على آية في المصحف ثم «علامة» لحفظها هنا.",
  },
  resumeReading: { fr: "Reprendre ma lecture", en: "Resume my reading", ar: "متابعة القراءة" },
  page: { fr: "page", en: "page", ar: "صفحة" },
  remove: { fr: "Retirer", en: "Remove", ar: "حذف" },
  surahIndex: { fr: "Index des sourates", en: "Surah index", ar: "فهرس السور" },
  surahIndexHint: {
    fr: "Les 114 sourates : touche une sourate pour ouvrir sa première page du mushaf.",
    en: "All 114 surahs: tap a surah to open its first mushaf page.",
    ar: "السور الـ114 كلها: اضغط على سورة لفتح أول صفحة لها في المصحف.",
  },
  indexSearch: { fr: "Rechercher dans l'index (nom ou numéro)", en: "Search the index (name or number)", ar: "البحث في الفهرس (الاسم أو الرقم)" },
  meccan: { fr: "Mecquoise", en: "Meccan", ar: "مكية" },
  medinan: { fr: "Médinoise", en: "Medinan", ar: "مدنية" },
  juz: { fr: "Juz", en: "Juz", ar: "الجزء" },
  verses: { fr: "versets", en: "verses", ar: "آية" },
  classificationNote: {
    fr: "Classification mecquoise/médinoise selon l'avis majoritaire reconnu ; pour quelques sourates, les savants divergent.",
    en: "Meccan/Medinan classification follows the recognised majority view; scholars differ on a few surahs.",
    ar: "تصنيف مكية ومدنية حسب القول المشهور، وفي بعض السور خلاف بين العلماء.",
  },
  hijriCalendar: { fr: "Calendrier hégirien", en: "Hijri calendar", ar: "التقويم الهجري" },
  todayHijri: { fr: "Aujourd'hui", en: "Today", ar: "اليوم" },
  upcoming: { fr: "Prochaines grandes dates", en: "Upcoming key dates", ar: "المناسبات القادمة" },
  inDays: { fr: (n: number) => (n === 0 ? "aujourd'hui" : n === 1 ? "demain" : `dans ${n} jours`), en: (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`), ar: (n: number) => (n === 0 ? "اليوم" : n === 1 ? "غداً" : `بعد ${n} يوماً`) },
  moonNote: {
    fr: "Dates calculées selon le calendrier Umm al-Qura. Selon l'observation de la lune dans chaque pays, une date religieuse peut varier d'un jour.",
    en: "Dates computed with the Umm al-Qura calendar. Depending on moon sighting in each country, a religious date may vary by one day.",
    ar: "تواريخ محسوبة بتقويم أم القرى. وحسب رؤية الهلال في كل بلد قد تختلف المناسبة بيوم واحد.",
  },
} as const;

type LKey = keyof typeof L;
const tr = (lang: Lang, key: LKey) => L[key][lang] as string;

interface SearchProps {
  lang: Lang;
  onOpen: (surah: number, ayah: number | null) => void;
}

export function QuranSearch({ lang, onOpen }: SearchProps) {
  const [query, setQuery] = useState("");
  const hits = useMemo(() => searchQuran(query), [query]);
  return (
    <div className="soft-card quran-tools">
      <div className="card-title">
        <Search size={18} />
        <strong>{tr(lang, "search")}</strong>
      </div>
      <input
        className="wide-select quran-search-input"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={tr(lang, "searchHint")}
        aria-label={tr(lang, "search")}
      />
      {query.trim() && hits.length === 0 && <p className="notice">{tr(lang, "noResult")}</p>}
      <div className="quran-results">
        {hits.map((hit) => {
          const m = surahMeta(hit.surah)!;
          return (
            <button
              key={`${hit.surah}:${hit.ayah ?? 0}`}
              className="quran-result"
              onClick={() => onOpen(hit.surah, hit.ayah)}
            >
              <span>
                {hit.surah}. {lang === "ar" ? m.nameAr : lang === "fr" ? m.nameFr : m.nameEn}
                {hit.ayah ? ` — ${tr(lang, "verse")} ${hit.ayah} (${hit.surah}:${hit.ayah})` : ` · ${m.ayahs} ${lang === "ar" ? "آية" : lang === "en" ? "verses" : "versets"}`}
              </span>
              <span dir="rtl" lang="ar">{m.nameAr}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface BookmarksProps {
  lang: Lang;
  bookmarks: QuranBookmark[];
  lastRead: QuranLastRead | null;
  onOpen: (surah: number, ayah: number | null, page?: number) => void;
  onRemove: (id: string) => void;
}

export function QuranBookmarks({ lang, bookmarks, lastRead, onOpen, onRemove }: BookmarksProps) {
  const lastMeta = lastRead ? surahMeta(lastRead.surah) : undefined;
  return (
    <div className="soft-card quran-tools">
      <div className="card-title">
        <BookmarkCheck size={18} />
        <strong>{tr(lang, "bookmarks")}</strong>
      </div>
      {lastRead && lastMeta && (
        <button
          className="primary-button quran-resume"
          onClick={() => onOpen(lastRead.surah, lastRead.ayah, lastRead.page)}
        >
          <Bookmark size={16} /> {tr(lang, "resumeReading")} :{" "}
          {lang === "ar" ? lastMeta.nameAr : lang === "fr" ? lastMeta.nameFr : lastMeta.nameEn}{" "}
          {lastRead.surah}:{lastRead.ayah} · {tr(lang, "page")} {lastRead.page}
        </button>
      )}
      {bookmarks.length === 0 && <p className="muted">{tr(lang, "noBookmark")}</p>}
      <div className="quran-results">
        {bookmarks.map((b) => {
          const m = surahMeta(b.surah);
          return (
            <div key={b.id} className="quran-bookmark-row">
              <button className="quran-result" onClick={() => onOpen(b.surah, b.ayah, b.page)}>
                <span>
                  {lang === "ar" ? b.surahNameAr : lang === "fr" ? (m?.nameFr ?? b.surahNameEn) : b.surahNameEn}{" "}
                  {b.surah}:{b.ayah} · {tr(lang, "page")} {b.page}
                </span>
                <span dir="rtl" lang="ar">{b.surahNameAr}</span>
              </button>
              <button
                className="chip"
                onClick={() => onRemove(b.id)}
                aria-label={`${tr(lang, "remove")} ${b.surah}:${b.ayah}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SurahIndexProps {
  lang: Lang;
  onOpen: (surah: number, ayah: number | null, page?: number) => void;
}

/** فهرس السور : index complet des 114 sourates (numéro, nom arabe et dans
 * la langue choisie, مكية/مدنية, page de début du mushaf de Médine, juz de
 * début, nombre de versets). Toucher une sourate ouvre sa première page.
 * Chiffres occidentaux 1234567890 partout, même en arabe (demande de Reda). */
export function SurahIndex({ lang, onOpen }: SurahIndexProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const list = useMemo(() => {
    const q = normalizeDigits(query).trim();
    if (!q) return SURAHS;
    if (/^\d{1,3}$/.test(q)) {
      const n = Number(q);
      return SURAHS.filter((m) => m.number === n);
    }
    const nq = normalizeSearch(q);
    return SURAHS.filter((m) =>
      [m.nameAr, m.nameEn, m.nameFr].some((name) => normalizeSearch(name).includes(nq)),
    );
  }, [query]);
  return (
    <div className="soft-card quran-tools">
      <div className="card-title">
        <BookOpen size={18} />
        <strong>
          {tr(lang, "surahIndex")}
          {lang !== "ar" ? " · فهرس السور" : ""}
        </strong>
      </div>
      <p className="muted">{tr(lang, "surahIndexHint")}</p>
      <button
        className="primary-button quran-resume"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <BookOpen size={16} /> {tr(lang, "surahIndex")} (114)
      </button>
      {open && (
        <>
          <input
            className="wide-select quran-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(lang, "indexSearch")}
            aria-label={tr(lang, "indexSearch")}
          />
          {list.length === 0 && <p className="notice">{tr(lang, "noResult")}</p>}
          <div className="surah-index-list" role="list">
            {list.map((m) => (
              <button
                key={m.number}
                className="surah-index-row"
                role="listitem"
                onClick={() => onOpen(m.number, null, m.startPage)}
              >
                <span className="surah-index-num">{m.number}</span>
                <span className="surah-index-main">
                  <strong>
                    {lang === "ar" ? `سورة ${m.nameAr}` : `${m.nameEn} · سورة ${m.nameAr}`}
                  </strong>
                  <small>
                    {lang === "fr" ? `${m.nameFr} · ` : ""}
                    {tr(lang, m.revelation)} · {m.ayahs} {tr(lang, "verses")}
                  </small>
                </span>
                <span className="surah-index-meta">
                  <span>{tr(lang, "page")} {m.startPage}</span>
                  <small>{tr(lang, "juz")} {m.startJuz}</small>
                </span>
              </button>
            ))}
          </div>
          <p className="muted">{tr(lang, "classificationNote")}</p>
        </>
      )}
    </div>
  );
}

export function HijriCard({ lang, dayKey = "" }: { lang: Lang; dayKey?: string }) {
  // dayKey change à minuit / retour au premier plan : recalcul du jour.
  const today = useMemo(() => hijriOf(new Date()), [dayKey]);
  const events = useMemo(() => upcomingEvents(new Date(), 6), [dayKey]);
  if (!today) return null;
  const locale = lang === "ar" ? "ar-u-nu-latn" : lang === "en" ? "en-GB" : "fr-FR";
  return (
    <div className="soft-card quran-tools">
      <div className="card-title">
        <CalendarDays size={18} />
        <strong>{tr(lang, "hijriCalendar")}</strong>
      </div>
      <p className="hijri-today">
        {tr(lang, "todayHijri")} : <strong>{formatHijri(today, lang)}</strong>
      </p>
      <p className="field-label">{tr(lang, "upcoming")}</p>
      <div className="hijri-events">
        {events.map(({ event, date, hijri, daysLeft }) => (
          <div key={`${event.month}-${event.day}-${hijri.year}`} className="hijri-event">
            <div>
              <strong>{event.name[lang]}</strong>
              <small>
                {formatHijri(hijri, lang)} ·{" "}
                {date.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}
                {event.note ? ` · ${event.note[lang]}` : ""}
              </small>
            </div>
            <span className="tag">{(L.inDays[lang] as (n: number) => string)(daysLeft)}</span>
          </div>
        ))}
      </div>
      <p className="muted">{tr(lang, "moonNote")}</p>
    </div>
  );
}
