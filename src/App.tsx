import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronLeft,
  CircleHelp,
  Fingerprint,
  Heart,
  Home,
  Languages,
  MoonStar,
  Settings,
  Sun,
  Sunrise,
  Bell,
  BellRing,
  BookMarked,
  MapPin,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from "lucide-react";
import type { Lang, PrayerName, PrayerStatus, RifqData } from "./types";
import { translations, t } from "./i18n";
import { adhkar } from "./content";
import { hadiths } from "./hadiths";
import { fetchHizb, fetchVerseDetail, QURAN_SOURCES } from "./quran";
import type { QuranAyah, VerseDetail } from "./quran";
import { playAdhan, stopAdhan } from "./adhan";
import { Geolocation } from "@capacitor/geolocation";
import { emptyDay, loadData, saveData, todayKey } from "./storage";
import {
  requestNotificationPermission,
  scheduleDailyReminders,
  schedulePrayerReminders,
  sendTestNotification,
} from "./notifications";
import {
  fetchPrayerTimes,
  fetchNextSevenDays,
  fetchPrayerTimesByCoords,
  fetchNextSevenDaysByCoords,
  nextPrayer,
} from "./prayerTimes";
import type { PrayerTimes } from "./types";

type Tab = "today" | "adhkar" | "library" | "tasbih" | "settings";
const prayers: PrayerName[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const phrases = [
  { id: "SubhanAllah", ar: "سُبْحَانَ اللَّهِ", tr: "SubḥānAllāh" },
  { id: "Alhamdulillah", ar: "الْحَمْدُ لِلَّهِ", tr: "Alḥamdu lillāh" },
  { id: "Allahu Akbar", ar: "اللَّهُ أَكْبَرُ", tr: "Allāhu akbar" },
  { id: "Astaghfirullah", ar: "أَسْتَغْفِرُ اللَّهَ", tr: "Astaghfirullāh" },
  {
    id: "La ilaha illa Allah",
    ar: "لَا إِلَهَ إِلَّا اللَّهُ",
    tr: "Lā ilāha illa Allāh",
  },
];
export default function App() {
  const [data, setData] = useState<RifqData | null>(null);
  const [tab, setTab] = useState<Tab>("today");
  const [period, setPeriod] = useState<"morning" | "evening">("morning");
  const [times, setTimes] = useState<PrayerTimes | null>(null);
  const [timesLoading, setTimesLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [libraryView, setLibraryView] = useState<"hadiths" | "quran">("hadiths");
  const [hadithFilter, setHadithFilter] = useState<string>("all");
  const [openHadith, setOpenHadith] = useState<string | null>(null);
  const [hizb, setHizb] = useState(1);
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);
  const [quranLoading, setQuranLoading] = useState(false);
  const [selectedAyah, setSelectedAyah] = useState<QuranAyah | null>(null);
  const [verseDetail, setVerseDetail] = useState<VerseDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const lang = data?.language ?? "fr";
  const dir = lang === "ar" ? "rtl" : "ltr";
  useEffect(() => {
    loadData().then((loaded) => {
      setData(loaded);
      if (loaded.lastHizb >= 1 && loaded.lastHizb <= 60) setHizb(loaded.lastHizb);
    });
  }, []);
  useEffect(() => {
    if (data) saveData(data);
  }, [data]);
  const today = todayKey();
  const day = data?.prayerDays[today] ?? emptyDay();
  const total = useMemo(
    () =>
      Object.values(data?.prayerDays ?? {}).reduce<number>(
        (sum, d) =>
          sum +
          Object.values(d).filter((x) => x === "done" || x === "late").length,
        0,
      ),
    [data],
  );
  const countRecent = (range: number) => {
    let count = 0;
    for (let i = 0; i < range; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      count += Object.values(data?.prayerDays[key] ?? {}).filter(
        (x) => x === "done" || x === "late",
      ).length;
    }
    return count;
  };
  const last7 = countRecent(7),
    last30 = countRecent(30);
  const dhikrCountKey = (id: string) => `${today}_${id}`;
  // Adhan prononcé à l'heure exacte quand l'application est ouverte.
  useEffect(() => {
    if (!data?.prayerTimes || data.prayerTimesDate !== todayKey()) return;
    const upcoming = nextPrayer(data.prayerTimes);
    if (!upcoming || !data.adhan[upcoming.name]) return;
    const delay = upcoming.at.getTime() - Date.now();
    if (delay <= 0 || delay > 6 * 60 * 60 * 1000) return;
    const timer = window.setTimeout(() => {
      playAdhan(upcoming.name);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [data?.prayerTimes, data?.prayerTimesDate, data?.adhan]);
  if (!data) return <div className="loading">رِفق</div>;
  const tr = (key: keyof typeof translations.fr) => t(lang, key);
  const update = (patch: Partial<RifqData>) =>
    setData((d) => (d ? { ...d, ...patch } : d));
  const setPrayer = (name: PrayerName, status: PrayerStatus) => {
    setData((d) =>
      d
        ? {
            ...d,
            prayerDays: {
              ...d.prayerDays,
              [today]: {
                ...(d.prayerDays[today] ?? emptyDay()),
                [name]: status,
              },
            },
          }
        : d,
    );
  };
  const nav: { id: Tab; label: string; icon: any }[] = [
    { id: "today", label: tr("today"), icon: Home },
    { id: "adhkar", label: tr("adhkar"), icon: Sunrise },
    { id: "library", label: tr("library"), icon: BookOpen },
    { id: "tasbih", label: tr("tasbih"), icon: Fingerprint },
    { id: "settings", label: tr("settings"), icon: Settings },
  ];
  const notify = async () => {
    try {
      const ok = await requestNotificationPermission();
      setNotice(ok ? "✓" : tr("notificationsInfo"));
      if (ok) await sendTestNotification(lang);
    } catch {
      setNotice(tr("notificationsInfo"));
    }
  };
  const scheduleAll = async (days: { date: string; times: PrayerTimes }[]) => {
    const anyReminder =
      data.reminders.beforePrayer ||
      data.reminders.afterPrayer ||
      data.reminders.morning ||
      data.reminders.evening ||
      data.reminders.daytime ||
      Object.values(data.adhan).some(Boolean);
    if (!anyReminder) return;
    const granted = await requestNotificationPermission();
    if (granted) await schedulePrayerReminders(lang, days, data.reminders, data.adhan);
  };
  const loadPrayerTimes = async () => {
    const useCoords = data.latitude != null && data.longitude != null && !data.city.trim();
    if (!useCoords && !data.city.trim()) {
      setNotice(
        lang === "fr"
          ? "Indique d’abord ta ville ou utilise la géolocalisation."
          : lang === "ar"
            ? "أدخل مدينتك أولاً أو استعمل تحديد الموقع."
            : "Enter your city first or use geolocation.",
      );
      return;
    }
    setTimesLoading(true);
    try {
      const next = useCoords
        ? await fetchPrayerTimesByCoords(data.latitude!, data.longitude!, data.calculationMethod, data.asrSchool)
        : await fetchPrayerTimes(data.city, data.country, data.calculationMethod, data.asrSchool);
      setTimes(next);
      update({ prayerTimes: next, prayerTimesDate: today });
      const days = useCoords
        ? await fetchNextSevenDaysByCoords(data.latitude!, data.longitude!, data.calculationMethod, data.asrSchool)
        : await fetchNextSevenDays(data.city, data.country, data.calculationMethod, data.asrSchool);
      await scheduleAll(days);
      setNotice(
        lang === "fr"
          ? "Horaires mis à jour, adhan programmé pour les prières activées."
          : lang === "ar"
            ? "تم تحديث المواقيت وبرمجة الأذان للصلوات المفعّلة."
            : "Prayer times updated, adhan scheduled for enabled prayers.",
      );
    } catch {
      setNotice(
        lang === "fr"
          ? "Impossible de récupérer les horaires. Vérifie la ville et ta connexion."
          : lang === "ar"
            ? "تعذر جلب المواقيت. تحقق من المدينة والاتصال."
            : "Could not load prayer times. Check the city and connection.",
      );
    } finally {
      setTimesLoading(false);
    }
  };
  const useGeolocation = async () => {
    setTimesLoading(true);
    try {
      const permission = await Geolocation.requestPermissions();
      if (permission.location !== "granted" && permission.coarseLocation !== "granted") {
        throw new Error("GEO_DENIED");
      }
      const position = await Geolocation.getCurrentPosition({ timeout: 15000 });
      const { latitude, longitude } = position.coords;
      update({ latitude, longitude, city: "", prayerTimes: null, prayerTimesDate: "" });
      const next = await fetchPrayerTimesByCoords(latitude, longitude, data.calculationMethod, data.asrSchool);
      setTimes(next);
      setData((d) => (d ? { ...d, latitude, longitude, city: "", prayerTimes: next, prayerTimesDate: today } : d));
      const days = await fetchNextSevenDaysByCoords(latitude, longitude, data.calculationMethod, data.asrSchool);
      await scheduleAll(days);
      setNotice(
        lang === "fr"
          ? "Position utilisée pour les horaires et l’adhan."
          : lang === "ar"
            ? "تم استعمال موقعك للمواقيت والأذان."
            : "Location used for prayer times and adhan.",
      );
    } catch {
      setNotice(
        lang === "fr"
          ? "Géolocalisation refusée ou indisponible. Tu peux écrire ta ville à la place."
          : lang === "ar"
            ? "تم رفض تحديد الموقع أو هو غير متاح. يمكنك كتابة مدينتك بدلاً من ذلك."
            : "Geolocation denied or unavailable. You can type your city instead.",
      );
    } finally {
      setTimesLoading(false);
    }
  };
  const testAdhan = () => {
    if (adhanPlaying) {
      stopAdhan();
      setAdhanPlaying(false);
      return;
    }
    const ok = playAdhan();
    setAdhanPlaying(ok);
    if (!ok) {
      setNotice(
        lang === "fr"
          ? "Aucune voix arabe de synthèse vocale sur cet appareil : installe une voix arabe dans les réglages Android."
          : lang === "ar"
            ? "لا يوجد صوت عربي لتحويل النص إلى كلام في هذا الجهاز."
            : "No Arabic text-to-speech voice on this device.",
      );
    }
  };
  const openHizb = async (n: number) => {
    setHizb(n);
    update({ lastHizb: n });
    setSelectedAyah(null);
    setVerseDetail(null);
    setQuranLoading(true);
    try {
      setAyahs(await fetchHizb(n));
    } catch {
      setAyahs([]);
      setNotice(
        lang === "fr"
          ? "Impossible de charger ce hizb. Vérifie ta connexion (les hizb déjà lus restent en cache)."
          : lang === "ar"
            ? "تعذر تحميل هذا الحزب. تحقق من الاتصال."
            : "Could not load this hizb. Check your connection.",
      );
    } finally {
      setQuranLoading(false);
    }
  };
  const openVerse = async (ayah: QuranAyah) => {
    setSelectedAyah(ayah);
    setVerseDetail(null);
    setDetailLoading(true);
    try {
      setVerseDetail(await fetchVerseDetail(ayah.surah, ayah.ayahInSurah));
    } catch {
      setNotice(
        lang === "fr"
          ? "Impossible de charger la traduction de ce verset. Vérifie ta connexion."
          : lang === "ar"
            ? "تعذر تحميل ترجمة هذه الآية."
            : "Could not load this verse translation.",
      );
    } finally {
      setDetailLoading(false);
    }
  };
  const visibleTimes =
    times ?? (data.prayerTimesDate === today ? data.prayerTimes : null);
  return (
    <main dir={dir} className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">ر</div>
          <div>
            <strong>{tr("appName")}</strong>
            <small>{tr("tagline")}</small>
          </div>
        </div>
        <select
          aria-label={tr("language")}
          value={lang}
          onChange={(e) => update({ language: e.target.value as Lang })}
        >
          <option value="fr">FR</option>
          <option value="en">EN</option>
          <option value="ar">AR</option>
        </select>
      </header>
      <section className="hero">
        <div className="hero-orb">
          <MoonStar size={24} />
        </div>
        <p className="eyebrow">رِفق · RIFQ</p>
        <h1>{tr("welcome")}</h1>
        <p>{tr("gentle")}</p>
        <div className="hero-foot">
          <Heart size={15} />
          {tr("noReset")}
        </div>
      </section>
      <div className="content">
        {tab === "today" && (
          <section>
            <div className="section-head">
              <div>
                <p className="eyebrow">{tr("todayProgress")}</p>
                <h2>{tr("prayers")}</h2>
              </div>
              <span className="date-pill">
                {new Date().toLocaleDateString(
                  lang === "ar" ? "ar" : lang === "en" ? "en-GB" : "fr-FR",
                  { weekday: "short", day: "numeric", month: "short" },
                )}
              </span>
            </div>
            <div className="prayer-list">
              {prayers.map((p, i) => (
                <div className="prayer-row" key={p}>
                  <div className="prayer-symbol">
                    {["ف", "ظ", "ع", "م", "ع"][i]}
                  </div>
                  <div className="prayer-name">
                    <strong>{p}</strong>
                    <small>
                      {visibleTimes?.[p] ? `${visibleTimes[p]} · ` : ""}
                      {tr(
                        day[p] === "done"
                          ? "done"
                          : day[p] === "late"
                            ? "late"
                            : "pending",
                      )}
                    </small>
                  </div>
                  <div className="prayer-actions">
                    <button
                      className={day[p] === "done" ? "status active" : "status"}
                      onClick={() =>
                        setPrayer(p, day[p] === "done" ? "pending" : "done")
                      }
                      aria-label={tr("done")}
                    >
                      <Check size={17} />
                    </button>
                    <button
                      className={
                        day[p] === "late" ? "status late-active" : "status"
                      }
                      onClick={() =>
                        setPrayer(p, day[p] === "late" ? "pending" : "late")
                      }
                      aria-label={tr("late")}
                    >
                      ↻
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {visibleTimes && nextPrayer(visibleTimes) && (
              <div className="soft-card next-prayer">
                <BellRing size={18} />
                <div>
                  <strong>
                    {lang === "fr"
                      ? `Prochaine prière : ${nextPrayer(visibleTimes)!.name} à ${nextPrayer(visibleTimes)!.time}`
                      : lang === "ar"
                        ? `الصلاة القادمة: ${nextPrayer(visibleTimes)!.name} على ${nextPrayer(visibleTimes)!.time}`
                        : `Next prayer: ${nextPrayer(visibleTimes)!.name} at ${nextPrayer(visibleTimes)!.time}`}
                  </strong>
                  <small>
                    {data.adhan[nextPrayer(visibleTimes)!.name]
                      ? lang === "ar"
                        ? "الأذان مفعّل لهذه الصلاة"
                        : lang === "en"
                          ? "Adhan enabled for this prayer"
                          : "Adhan activé pour cette prière"
                      : lang === "ar"
                        ? "الأذان متوقف لهذه الصلاة"
                        : lang === "en"
                          ? "Adhan off for this prayer"
                          : "Adhan coupé pour cette prière"}
                  </small>
                </div>
              </div>
            )}
            <div className="stat-card">
              <div className="stat-number">{total}</div>
              <div>
                <strong>{tr("validated")}</strong>
                <small>{tr("noReset")}</small>
              </div>
              <Heart className="gold-icon" />
            </div>
            <div className="stat-range">
              <div>
                <strong>{last7}</strong>
                <span>
                  {lang === "fr"
                    ? "7 derniers jours"
                    : lang === "ar"
                      ? "آخر 7 أيام"
                      : "Last 7 days"}
                </span>
              </div>
              <div>
                <strong>{last30}</strong>
                <span>
                  {lang === "fr"
                    ? "30 derniers jours"
                    : lang === "ar"
                      ? "آخر 30 يوماً"
                      : "Last 30 days"}
                </span>
              </div>
            </div>
            <div className="soft-card">
              <div className="card-title">
                <RotateCcw size={18} />
                <strong>{tr("resume")}</strong>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={data.easyMode}
                    onChange={(e) => update({ easyMode: e.target.checked })}
                  />
                  <span />
                </label>
              </div>
              <p>{tr("resumeText")}</p>
              <div className="target-line">
                <span>{tr("target")}</span>
                <select
                  value={data.easyTarget}
                  onChange={(e) =>
                    update({ easyTarget: Number(e.target.value) })
                  }
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>
        )}
        {tab === "adhkar" && (
          <section>
            <div className="section-head">
              <div>
                <p className="eyebrow">أذكار الصباح والمساء</p>
                <h2>{tr("adhkar")}</h2>
              </div>
            </div>
            <div className="segmented">
              <button
                className={period === "morning" ? "selected" : ""}
                onClick={() => setPeriod("morning")}
              >
                <Sunrise size={16} />
                {tr("morning")}
              </button>
              <button
                className={period === "evening" ? "selected" : ""}
                onClick={() => setPeriod("evening")}
              >
                <MoonStar size={16} />
                {tr("evening")}
              </button>
            </div>
            {adhkar
              .filter((x) => x.category === period)
              .map((item) => (
                <DhikrCard
                  key={item.id}
                  item={item}
                  lang={lang}
                  count={data.dhikrCounts[dhikrCountKey(item.id)] ?? 0}
                  setCount={(n) =>
                    update({
                      dhikrCounts: {
                        ...data.dhikrCounts,
                        [dhikrCountKey(item.id)]: n,
                      },
                    })
                  }
                />
              ))}
          </section>
        )}
        {tab === "library" && (
          <section>
            <p className="eyebrow">العلم والذكر</p>
            <h2>{tr("library")}</h2>
            <div className="segmented">
              <button
                className={libraryView === "hadiths" ? "selected" : ""}
                onClick={() => setLibraryView("hadiths")}
              >
                <BookOpen size={16} />
                {lang === "ar" ? "الأحاديث" : lang === "en" ? "Hadiths" : "Hadiths"}
              </button>
              <button
                className={libraryView === "quran" ? "selected" : ""}
                onClick={() => {
                  setLibraryView("quran");
                  if (!ayahs.length) openHizb(hizb);
                }}
              >
                <BookMarked size={16} />
                {lang === "ar"
                  ? "القرآن الكريم · ٦٠ حزباً"
                  : lang === "en"
                    ? "Quran · 60 hizb"
                    : "Coran · 60 hizb"}
              </button>
            </div>
            {libraryView === "hadiths" && (
              <>
                <p className="muted">
                  {lang === "fr"
                    ? `${hadiths.length} hadiths authentiques avec recueil et numéro. Touche un hadith pour l’explication phrase par phrase en arabe et en français (شرح مبسط, explication simplifiée du sens).`
                    : lang === "ar"
                      ? `${hadiths.length} حديثاً صحيحاً مع المصدر والرقم. اضغط على الحديث لعرض الشرح المبسط جملة جملة بالعربية والفرنسية.`
                      : `${hadiths.length} authentic hadiths with collection and number. Tap a hadith for the phrase-by-phrase explanation in Arabic and French.`}
                </p>
                <div className="filter-row">
                  {(
                    [
                      ["all", lang === "ar" ? "الكل" : lang === "en" ? "All" : "Tous"],
                      ["morning", lang === "ar" ? "الصباح" : lang === "en" ? "Morning" : "Matin · الصباح"],
                      ["prayer", tr("prayerHadiths")],
                      ["constancy", tr("constancy")],
                      ["character", lang === "ar" ? "الأخلاق" : lang === "en" ? "Character" : "Caractère"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      className={hadithFilter === id ? "chip selected" : "chip"}
                      onClick={() => setHadithFilter(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {hadiths
                  .filter((h) => hadithFilter === "all" || h.category === hadithFilter)
                  .map((h) => (
                    <article className="dhikr-card" key={h.id}>
                      <button
                        className="hadith-head"
                        onClick={() => setOpenHadith(openHadith === h.id ? null : h.id)}
                        aria-expanded={openHadith === h.id}
                      >
                        <span className="tag">
                          {h.category === "morning"
                            ? lang === "ar"
                              ? "الصباح"
                              : lang === "en"
                                ? "Morning"
                                : "Matin"
                            : tr(h.category as any)}
                        </span>
                        <strong>{lang === "ar" ? h.titleAr : h.titleFr}</strong>
                        <span>{openHadith === h.id ? "−" : "+"}</span>
                      </button>
                      <p className="arabic" dir="rtl">
                        {h.arabic}
                      </p>
                      <p>{lang === "ar" ? h.titleAr : lang === "en" ? h.en : h.fr}</p>
                      {openHadith === h.id && (
                        <div className="segments">
                          <p className="eyebrow">
                            {lang === "ar"
                              ? "الشرح المبسط جملة جملة"
                              : "Explication phrase par phrase · الشرح المبسط"}
                          </p>
                          {h.segments.map((seg, i) => (
                            <div className="segment" key={i}>
                              <p className="arabic segment-ar" dir="rtl">
                                {seg.ar}
                              </p>
                              <p className="segment-fr">{seg.fr}</p>
                              <p dir="rtl" className="segment-explain-ar">
                                {seg.explainAr}
                              </p>
                              <p className="segment-explain-fr">{seg.explainFr}</p>
                            </div>
                          ))}
                        </div>
                      )}
                      <small>
                        {tr("source")} :{" "}
                        <a href={h.sourceUrl} target="_blank" rel="noreferrer">
                          {h.source}
                        </a>
                      </small>
                    </article>
                  ))}
                <h2 className="subheading">{tr("after")}</h2>
                {adhkar
                  .filter((x) => ["after", "before", "daily"].includes(x.category))
                  .map((item) => (
                    <DhikrCard
                      key={item.id}
                      item={item}
                      lang={lang}
                      count={data.dhikrCounts[dhikrCountKey(item.id)] ?? 0}
                      setCount={(n) =>
                        update({
                          dhikrCounts: {
                            ...data.dhikrCounts,
                            [dhikrCountKey(item.id)]: n,
                          },
                        })
                      }
                    />
                  ))}
              </>
            )}
            {libraryView === "quran" && (
              <>
                <p className="muted">
                  {lang === "fr"
                    ? "Le Coran complet en 60 hizb. Touche un verset pour son sens et son explication dans le contexte, en français et en anglais, avec le tafsir arabe al-Muyassar."
                    : lang === "ar"
                      ? "القرآن الكريم كاملاً في ستين حزباً. اضغط على أي آية لعرض معناها وشرحها في السياق بالفرنسية والإنجليزية، مع التفسير الميسر."
                      : "The complete Quran in 60 hizb. Tap any verse for its meaning and contextual explanation in French and English, with the Arabic tafsir al-Muyassar."}
                </p>
                <div className="hizb-grid" role="list" aria-label="60 hizb">
                  {Array.from({ length: 60 }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      className={hizb === n ? "hizb-btn selected" : "hizb-btn"}
                      onClick={() => openHizb(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="hizb-nav">
                  <button disabled={hizb <= 1} onClick={() => openHizb(hizb - 1)}>
                    {lang === "ar" ? "الحزب السابق" : lang === "en" ? "Previous hizb" : "Hizb précédent"}
                  </button>
                  <strong>
                    {lang === "ar" ? `الحزب ${hizb} / ٦٠` : `Hizb ${hizb} / 60`}
                  </strong>
                  <button disabled={hizb >= 60} onClick={() => openHizb(hizb + 1)}>
                    {lang === "ar" ? "الحزب التالي" : lang === "en" ? "Next hizb" : "Hizb suivant"}
                  </button>
                </div>
                {quranLoading && (
                  <p className="notice">
                    {lang === "ar" ? "جارٍ التحميل…" : lang === "en" ? "Loading…" : "Chargement du hizb…"}
                  </p>
                )}
                {!quranLoading && ayahs.length > 0 && (
                  <div className="quran-page">
                    {ayahs.map((ayah, index) => {
                      const newSurah = index === 0 || ayahs[index - 1].surah !== ayah.surah;
                      return (
                        <span key={ayah.number}>
                          {newSurah && (
                            <span className="surah-head">
                              {ayah.surahNameAr} · {ayah.surahNameEn} ({ayah.surah})
                            </span>
                          )}
                          <button
                            className={
                              selectedAyah?.number === ayah.number ? "ayah selected" : "ayah"
                            }
                            onClick={() => openVerse(ayah)}
                            aria-label={`${ayah.surah}:${ayah.ayahInSurah}`}
                          >
                            {ayah.text}
                            <span className="ayah-num">﴿{ayah.ayahInSurah}﴾</span>
                          </button>{" "}
                        </span>
                      );
                    })}
                  </div>
                )}
                {selectedAyah && (
                  <article className="verse-detail" aria-live="polite">
                    <div className="verse-detail-head">
                      <strong>
                        {selectedAyah.surahNameAr} · {selectedAyah.surahNameEn}{" "}
                        {selectedAyah.surah}:{selectedAyah.ayahInSurah}
                      </strong>
                      <button
                        onClick={() => {
                          setSelectedAyah(null);
                          setVerseDetail(null);
                        }}
                        aria-label="Fermer"
                      >
                        <X size={17} />
                      </button>
                    </div>
                    <p className="arabic" dir="rtl">
                      {selectedAyah.text}
                    </p>
                    {detailLoading && <p className="muted">…</p>}
                    {verseDetail && (
                      <>
                        <h3>🇫🇷 Sens en français</h3>
                        <p>{verseDetail.fr}</p>
                        {verseDetail.frFootnotes && (
                          <>
                            <h4>Explication dans le contexte (notes QuranEnc)</h4>
                            <p className="footnotes">{verseDetail.frFootnotes}</p>
                          </>
                        )}
                        <h3>🇬🇧 Meaning in English</h3>
                        <p>{verseDetail.en}</p>
                        {verseDetail.enFootnotes && (
                          <>
                            <h4>Explanation in context (QuranEnc footnotes)</h4>
                            <p className="footnotes">{verseDetail.enFootnotes}</p>
                          </>
                        )}
                        {verseDetail.tafsirAr && (
                          <>
                            <h3 dir="rtl">التفسير الميسر</h3>
                            <p dir="rtl" className="tafsir-ar">
                              {verseDetail.tafsirAr}
                            </p>
                          </>
                        )}
                        <p className="muted">
                          {lang === "ar"
                            ? "لا يوجد تفسير كامل حر الحقوق بالفرنسية والإنجليزية لكل الآيات، لذلك تعرض التطبيق الترجمتين الكاملتين مع ملاحظاتهما الرسمية والتفسير الميسر بالعربية، دون اختراع أي شرح."
                            : "Il n’existe pas de tafsir complet libre de droits en français et en anglais pour les 6236 versets : l’application affiche les traductions complètes FR/EN avec leurs notes officielles et le tafsir arabe al-Muyassar, sans inventer d’explication."}
                        </p>
                      </>
                    )}
                  </article>
                )}
                <p className="muted sources-note">
                  {QURAN_SOURCES.arabic} {QURAN_SOURCES.french} {QURAN_SOURCES.english}{" "}
                  {QURAN_SOURCES.tafsir}
                </p>
              </>
            )}
          </section>
        )}
        {tab === "tasbih" && (
          <section className="tasbih-page">
            <p className="eyebrow">سُبْحَانَ اللَّهِ</p>
            <h2>{tr("tasbih")}</h2>
            <label className="field-label">{tr("choosePhrase")}</label>
            <select
              className="wide-select"
              value={data.tasbihPhrase}
              onChange={(e) =>
                update({ tasbihPhrase: e.target.value, tasbihCount: 0 })
              }
            >
              {phrases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} · {p.ar}
                </option>
              ))}
            </select>
            <div className="tasbih-circle">
              <small>{tr("count")}</small>
              <strong>{data.tasbihCount}</strong>
              <span>{phrases.find((p) => p.id === data.tasbihPhrase)?.ar}</span>
            </div>
            <button
              className="count-button"
              onClick={() => update({ tasbihCount: data.tasbihCount + 1 })}
              aria-label="Count tasbih"
            >
              <Fingerprint size={34} />
            </button>
            <div className="goal-row">
              <span>{tr("goal")}</span>
              {[33, 100, 0].map((n) => (
                <button
                  className={
                    data.tasbihGoal === (n || null) ? "goal-selected" : ""
                  }
                  key={n}
                  onClick={() =>
                    update({ tasbihGoal: n || null, tasbihCount: 0 })
                  }
                >
                  {n || tr("free")}
                </button>
              ))}
            </div>
            <button
              className="text-button"
              onClick={() => update({ tasbihCount: 0 })}
            >
              <RotateCcw size={15} />
              {tr("reset")}
            </button>
            {data.tasbihGoal && data.tasbihCount >= data.tasbihGoal && (
              <p className="success">{tr("completed")} ✨</p>
            )}
          </section>
        )}
        {tab === "settings" && (
          <section>
            <p className="eyebrow">RIFQ</p>
            <h2>{tr("settings")}</h2>
            <div className="soft-card">
              <div className="card-title">
                <Languages size={18} />
                <strong>{tr("language")}</strong>
              </div>
              <select
                className="wide-select"
                value={lang}
                onChange={(e) => update({ language: e.target.value as Lang })}
              >
                <option value="fr">Français</option>
                <option value="en">English</option>
                <option value="ar">العربية</option>
              </select>
            </div>
            <div className="soft-card">
              <div className="card-title">
                <Sun size={18} />
                <strong>
                  {lang === "fr"
                    ? "Horaires de prière"
                    : lang === "ar"
                      ? "مواقيت الصلاة"
                      : "Prayer times"}
                </strong>
              </div>
              <label className="field-label">
                {lang === "fr" ? "Ville" : lang === "ar" ? "المدينة" : "City"}
              </label>
              <input
                className="wide-select"
                value={data.city}
                placeholder={
                  lang === "fr"
                    ? "Ex. Marseille"
                    : lang === "ar"
                      ? "مثال: مرسيليا"
                      : "e.g. Marseille"
                }
                onChange={(e) =>
                  update({
                    city: e.target.value,
                    prayerTimes: null,
                    prayerTimesDate: "",
                  })
                }
              />
              <label className="field-label">
                {lang === "fr" ? "Pays" : lang === "ar" ? "الدولة" : "Country"}
              </label>
              <input
                className="wide-select"
                value={data.country}
                onChange={(e) =>
                  update({
                    country: e.target.value,
                    prayerTimes: null,
                    prayerTimesDate: "",
                  })
                }
              />
              <label className="field-label">
                {lang === "fr"
                  ? "Méthode de calcul"
                  : lang === "ar"
                    ? "طريقة الحساب"
                    : "Calculation method"}
              </label>
              <select
                className="wide-select"
                value={data.calculationMethod}
                onChange={(e) =>
                  update({
                    calculationMethod: Number(e.target.value),
                    prayerTimes: null,
                    prayerTimesDate: "",
                  })
                }
              >
                <option value={12}>UOIF – France</option>
                <option value={3}>Muslim World League</option>
                <option value={2}>ISNA</option>
                <option value={4}>Umm al-Qura</option>
                <option value={5}>Egyptian General Authority</option>
              </select>
              <label className="field-label">
                {lang === "fr"
                  ? "Calcul de l’Asr"
                  : lang === "ar"
                    ? "حساب العصر"
                    : "Asr calculation"}
              </label>
              <select
                className="wide-select"
                value={data.asrSchool}
                onChange={(e) =>
                  update({
                    asrSchool: Number(e.target.value),
                    prayerTimes: null,
                    prayerTimesDate: "",
                  })
                }
              >
                <option value={0}>Standard</option>
                <option value={1}>Hanafi</option>
              </select>
              <button
                className="primary-button"
                onClick={loadPrayerTimes}
                disabled={timesLoading}
              >
                {timesLoading
                  ? lang === "fr"
                    ? "Chargement…"
                    : "Loading…"
                  : lang === "fr"
                    ? "Calculer les horaires"
                    : lang === "ar"
                      ? "احسب المواقيت"
                      : "Get prayer times"}
              </button>
              <button
                className="primary-button secondary-button"
                onClick={useGeolocation}
                disabled={timesLoading}
              >
                <MapPin size={16} />{" "}
                {lang === "fr"
                  ? "Utiliser ma position (GPS)"
                  : lang === "ar"
                    ? "استعمال موقعي (GPS)"
                    : "Use my location (GPS)"}
              </button>
              {data.latitude != null && data.longitude != null && !data.city.trim() && (
                <p className="muted">
                  GPS : {data.latitude.toFixed(3)}, {data.longitude.toFixed(3)}
                </p>
              )}
              <p className="muted">
                {lang === "fr"
                  ? "Les horaires dépendent de la méthode choisie et peuvent différer de ceux de ta mosquée. Compare-les avec la référence locale."
                  : lang === "ar"
                    ? "قد تختلف المواقيت حسب طريقة الحساب عن مواقيت مسجدك المحلي."
                    : "Times depend on the selected method and may differ from your local mosque. Compare with your local authority."}
              </p>
            </div>
            <div className="soft-card">
              <div className="card-title">
                <BellRing size={18} />
                <strong>
                  {lang === "fr"
                    ? "Adhan à l’heure de la prière"
                    : lang === "ar"
                      ? "الأذان عند وقت الصلاة"
                      : "Adhan at prayer time"}
                </strong>
              </div>
              <p className="muted">
                {lang === "fr"
                  ? "À l’heure exacte de chaque prière activée : notification sonore, et adhan prononcé en arabe si l’application est ouverte. Pense à autoriser les notifications et à retirer l’optimisation de batterie pour Rifq dans les réglages Android."
                  : lang === "ar"
                    ? "عند وقت كل صلاة مفعّلة تماماً: إشعار صوتي، وأذان منطوق بالعربية إذا كان التطبيق مفتوحاً. اسمح بالإشعارات وأوقف تحسين البطارية عن التطبيق."
                    : "At the exact time of each enabled prayer: a sound notification, and the adhan spoken in Arabic if the app is open. Allow notifications and exempt Rifq from battery optimisation in Android settings."}
              </p>
              {prayers.map((name) => (
                <div className="reminder-row" key={name}>
                  <span>
                    <Volume2 size={15} /> {name}
                    {visibleTimes?.[name] ? ` · ${visibleTimes[name]}` : ""}
                  </span>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={data.adhan[name]}
                      onChange={(e) => {
                        const adhan = { ...data.adhan, [name]: e.target.checked };
                        update({ adhan });
                        (async () => {
                          try {
                            if (data.city.trim()) {
                              const days = await fetchNextSevenDays(
                                data.city,
                                data.country,
                                data.calculationMethod,
                                data.asrSchool,
                              );
                              const granted = await requestNotificationPermission();
                              if (granted)
                                await schedulePrayerReminders(lang, days, data.reminders, adhan);
                            } else if (data.latitude != null && data.longitude != null) {
                              const days = await fetchNextSevenDaysByCoords(
                                data.latitude,
                                data.longitude,
                                data.calculationMethod,
                                data.asrSchool,
                              );
                              const granted = await requestNotificationPermission();
                              if (granted)
                                await schedulePrayerReminders(lang, days, data.reminders, adhan);
                            }
                          } catch {
                            setNotice(tr("notificationsInfo"));
                          }
                        })();
                      }}
                    />
                    <span />
                  </label>
                </div>
              ))}
              <button className="primary-button" onClick={testAdhan}>
                {adhanPlaying ? <Square size={16} /> : <Play size={16} />}{" "}
                {adhanPlaying
                  ? lang === "ar"
                    ? "إيقاف الأذان"
                    : lang === "en"
                      ? "Stop the adhan"
                      : "Arrêter l’adhan"
                  : lang === "ar"
                    ? "سماع الأذان الآن"
                    : lang === "en"
                      ? "Hear the adhan now"
                      : "Écouter l’adhan maintenant"}
              </button>
            </div>
            <div className="soft-card">
              <div className="card-title">
                <Bell size={18} />
                <strong>{tr("reminders")}</strong>
              </div>
              {(
                [
                  ["morning", "morningReminder"],
                  ["evening", "eveningReminder"],
                  ["beforePrayer", "beforeReminder"],
                  ["afterPrayer", "afterReminder"],
                  ["daytime", "daytimeReminder"],
                ] as const
              ).map(([id, label]) => (
                <div className="reminder-row" key={id}>
                  <span>{tr(label)}</span>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={data.reminders[id]}
                      onChange={(e) => {
                        const reminders = {
                          ...data.reminders,
                          [id]: e.target.checked,
                        };
                        update({ reminders });
                        (async () => {
                          try {
                            const allowed =
                              await requestNotificationPermission();
                            if (!allowed) return;
                            if (data.city.trim()) {
                              const days = await fetchNextSevenDays(
                                data.city,
                                data.country,
                                data.calculationMethod,
                                data.asrSchool,
                              );
                              await schedulePrayerReminders(
                                lang,
                                days,
                                reminders,
                                data.adhan,
                              );
                            } else {
                              await scheduleDailyReminders(
                                lang,
                                reminders.morning,
                                reminders.evening,
                                reminders.daytime,
                              );
                            }
                          } catch {
                            setNotice(tr("notificationsInfo"));
                          }
                        })();
                      }}
                    />
                    <span />
                  </label>
                </div>
              ))}
              <button className="primary-button" onClick={notify}>
                {tr("permission")}
              </button>
              <p className="muted">{tr("notificationsInfo")}</p>
            </div>
            <div className="soft-card">
              <p>{tr("saved")}</p>
              <small>{tr("installNote")}</small>
            </div>
          </section>
        )}
        {notice && (
          <p className="notice" onClick={() => setNotice("")}>
            {notice}
          </p>
        )}
      </div>
      <nav className="bottom-nav">
        {nav.map((n) => (
          <button
            key={n.id}
            className={tab === n.id ? "nav-active" : ""}
            onClick={() => setTab(n.id)}
          >
            <n.icon size={19} />
            <span>{n.label}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
function DhikrCard({
  item,
  lang,
  count,
  setCount,
}: {
  item: (typeof adhkar)[number];
  lang: Lang;
  count: number;
  setCount: (n: number) => void;
}) {
  const target = item.repetitions;
  return (
    <article className="dhikr-card">
      <div className="dhikr-meta">
        <span className="tag">{target}×</span>
        <span>
          {count}/{target}
        </span>
      </div>
      <p className="arabic" dir="rtl">
        {item.arabic}
      </p>
      <p className="translit">{item.transliteration}</p>
      <p>{item[lang]}</p>
      <small>
        Source :{" "}
        <a href={item.sourceUrl} target="_blank" rel="noreferrer">
          {item.source}
        </a>
      </small>
      <div className="repeat-controls">
        <button onClick={() => setCount(Math.max(0, count - 1))}>−</button>
        <button
          className="repeat-main"
          onClick={() => setCount(count >= target ? 0 : count + 1)}
        >
          {count >= target ? "✓" : `+1`}
        </button>
        <button onClick={() => setCount(0)}>↻</button>
      </div>
    </article>
  );
}
