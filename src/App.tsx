import { useEffect, useMemo, useRef, useState } from "react";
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
  Bookmark,
  BookmarkCheck,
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
import { hadithI18n, adhkarSourceI18n } from "./hadiths-i18n";
import {
  cachedPageAyahs,
  fetchAyah,
  fetchPage,
  fetchVerseDetail,
  firstPageOfHizb,
  JUZ_NAMES_AR,
  TOTAL_PAGES,
  QURAN_SOURCES,
} from "./quran";
import type { QuranAyah, VerseDetail } from "./quran";
import { playAdhan, stopAdhan } from "./adhan";
import { Capacitor } from "@capacitor/core";
import { getCurrentPosition } from "./geolocation";
import logoUrl from "./assets/logo.svg";
import { emptyDay, loadData, saveData, todayKey } from "./storage";
import {
  cancelPrayerNotifications,
  checkExactAlarm,
  checkNotificationPermission,
  pendingNotificationCount,
  requestExactAlarm,
  requestNotificationPermission,
  scheduleDailyReminders,
  schedulePrayerReminders,
  sendTestNotification,
} from "./notifications";
import {
  fetchNextSevenDays,
  fetchNextSevenDaysByCoords,
  fetchPrayerTimesByCoordsInfo,
  fetchPrayerTimesInfo,
  nextPrayer,
} from "./prayerTimes";
import { surahMeta } from "./surahs";
import type { PrayerTimes } from "./types";
import RamadanProgram from "./RamadanProgram";
import Qibla from "./Qibla";
import Quiz from "./Quiz";
import Sira from "./Sira";
import Games from "./Games";
import { HijriCard, QuranBookmarks, QuranSearch, SurahIndex, isLocalFileContext } from "./QuranTools";

type Tab = "today" | "adhkar" | "library" | "tasbih" | "settings";
const prayers: PrayerName[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const prayerNames: Record<Lang, Record<PrayerName, string>> = {
  fr: { Fajr: "Fajr", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha" },
  en: { Fajr: "Fajr", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha" },
  ar: { Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" },
};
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
  // Message d'information/erreur SCOPÉ à la vue qui l'a produit : une
  // erreur de page du mushaf ne doit jamais s'afficher sur le Quiz ou un
  // autre onglet (bug signalé par Reda le 27 décembre 2026). Le rendu ne
  // montre le message que si la vue actuelle est celle d'origine, et tout
  // changement d'onglet/section l'efface.
  const [notice, setNoticeState] = useState<{ text: string; scope: string } | null>(null);
  const [libraryView, setLibraryView] = useState<"hadiths" | "quran" | "sira" | "quiz" | "games">("hadiths");
  const noticeScope = tab === "library" ? `library:${libraryView}` : tab;
  const setNotice = (text: string, scope: string = noticeScope) =>
    setNoticeState(text ? { text, scope } : null);
  useEffect(() => {
    setNoticeState(null);
  }, [tab, libraryView]);
  const [hadithFilter, setHadithFilter] = useState<string>("all");
  const [openHadith, setOpenHadith] = useState<string | null>(null);
  const [hizb, setHizb] = useState(1);
  const [page, setPage] = useState(1);
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);
  const [quranLoading, setQuranLoading] = useState(false);
  const [slideDir, setSlideDir] = useState<"next" | "prev" | "">("");
  // Couleurs de l'application : clair le matin, sombre le soir (bascule manuelle possible).
  const [mushafTheme, setMushafTheme] = useState<"morning" | "evening">(() => {
    const h = new Date().getHours();
    return h >= 5 && h < 18 ? "morning" : "evening";
  });
  // Écran d'ouverture : à chaque lancement, la prière sur le Prophète ﷺ
  // et la mention de sadaqa jariya pour la famille de Reda.
  // Affichage court, toucher ou bouton pour continuer, jamais bloquant.
  const [showSplash, setShowSplash] = useState(true);
  const [splashLeaving, setSplashLeaving] = useState(false);
  const splashTimer = useRef<number | null>(null);
  const dismissSplash = () => {
    if (splashLeaving) return;
    if (splashTimer.current) window.clearTimeout(splashTimer.current);
    setSplashLeaving(true);
    window.setTimeout(() => setShowSplash(false), 380);
  };
  useEffect(() => {
    splashTimer.current = window.setTimeout(() => dismissSplash(), 10000);
    return () => {
      if (splashTimer.current) window.clearTimeout(splashTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [selectedAyah, setSelectedAyah] = useState<QuranAyah | null>(null);
  const [verseDetail, setVerseDetail] = useState<VerseDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const suppressAyahClickUntil = useRef(0);
  const quranNavToken = useRef(0);
  const verseToken = useRef(0);
  const cancelDebounce = useRef<number | null>(null);
  // Jour local courant : bascule à minuit (app ouverte) et au retour au
  // premier plan, pour date, hégirien, compteurs et prochaine prière.
  const [dayKey, setDayKey] = useState(() => todayKey());
  const [tomorrowTimes, setTomorrowTimes] = useState<PrayerTimes | null>(null);
  const tomorrowFor = useRef("");
  const [adhanPlaying, setAdhanPlaying] = useState(false);
  const [notifStatus, setNotifStatus] = useState<{
    granted: boolean | null; exact: boolean | null; pending: number | null;
  }>({ granted: null, exact: null, pending: null });
  const refreshNotifStatus = async () => {
    const [granted, exact, pending] = await Promise.all([
      checkNotificationPermission(), checkExactAlarm(), pendingNotificationCount(),
    ]);
    setNotifStatus({ granted, exact, pending });
  };
  const autoScheduled = useRef(false);
  const lang = data?.language ?? "fr";
  const dir = lang === "ar" ? "rtl" : "ltr";
  useEffect(() => {
    loadData().then((loaded) => {
      setData(loaded);
      if (loaded.lastHizb >= 1 && loaded.lastHizb <= 60) setHizb(loaded.lastHizb);
      if (loaded.lastPage >= 1 && loaded.lastPage <= TOTAL_PAGES) setPage(loaded.lastPage);
    });
  }, []);
  useEffect(() => {
    if (data) saveData(data);
  }, [data]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);
  useEffect(() => {
    const checkDay = () => {
      const nowKey = todayKey();
      if (nowKey !== dayKey) {
        setDayKey(nowKey);
        setTimes(null);
        setTomorrowTimes(null);
        tomorrowFor.current = "";
        // Reprogrammer horaires/notifications pour le nouveau jour.
        autoScheduled.current = false;
        setData((d) => (d ? { ...d } : d));
      }
    };
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
    const timer = window.setTimeout(checkDay, Math.max(1000, nextMidnight.getTime() - now.getTime()));
    const interval = window.setInterval(checkDay, 60000);
    const onVisible = () => { if (document.visibilityState === "visible") checkDay(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [dayKey]);
  // À CHAQUE ouverture : horaires du jour rafraîchis si périmés et
  // adhan + rappels reprogrammés sur 14 jours (si permission déjà accordée,
  // sans fenêtre surprise). Corrige la disparition après 7 jours/redémarrage.
  useEffect(() => {
    if (!data || autoScheduled.current) return;
    autoScheduled.current = true;
    (async () => {
      try {
        await refreshNotifStatus();
        const granted = await checkNotificationPermission();
        const hasPlace = data.city.trim() ||
          (data.latitude != null && data.longitude != null);
        if (!hasPlace) {
          // Ni ville ni GPS : les anciennes notifications prière/adhan
          // (ancien lieu) ne doivent plus sonner.
          await cancelPrayerNotifications();
          if (granted) await scheduleDailyReminders(
            data.language, data.reminders.morning,
            data.reminders.evening, data.reminders.daytime);
          return;
        }
        const days = data.city.trim()
          ? await fetchNextSevenDays(data.city, data.country, data.calculationMethod, data.asrSchool)
          : await fetchNextSevenDaysByCoords(data.latitude!, data.longitude!, data.calculationMethod, data.asrSchool);
        if (days[0]) {
          setTimes(days[0].times);
          if (days[1]) setTomorrowTimes(days[1].times);
          if (data.prayerTimesDate !== days[0].date || (days[0].timezone && data.prayerTimezone !== days[0].timezone)) {
            setData((d) => d ? { ...d, prayerTimes: days[0].times, prayerTimesDate: days[0].date, prayerTimezone: days[0].timezone ?? d.prayerTimezone } : d);
          }
        }
        if (granted) {
          await schedulePrayerReminders(data.language, days, data.reminders, data.adhan, days[0]?.timezone ?? "");
          await refreshNotifStatus();
        }
      } catch { /* hors ligne : les notifications déjà programmées restent */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  const today = dayKey;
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
    if (!data?.prayerTimes || data.prayerTimesDate !== dayKey) return;
    const upcoming = nextPrayer(data.prayerTimes);
    if (!upcoming || !data.adhan[upcoming.name]) return;
    const delay = upcoming.at.getTime() - Date.now();
    if (delay <= 0 || delay > 6 * 60 * 60 * 1000) return;
    const timer = window.setTimeout(() => {
      playAdhan(upcoming.name);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [data?.prayerTimes, data?.prayerTimesDate, data?.adhan, dayKey]);
  // Après Isha : horaires de demain pour annoncer Fajr demain (ou message
  // honnête si indisponibles hors ligne).
  useEffect(() => {
    if (!data?.prayerTimes || data.prayerTimesDate !== dayKey) return;
    if (nextPrayer(data.prayerTimes)) return;
    const placeKey = `${dayKey}|${data.city}|${data.country}|${data.latitude}|${data.longitude}|${data.calculationMethod}|${data.asrSchool}`;
    if (tomorrowFor.current === placeKey) return;
    tomorrowFor.current = placeKey;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    (async () => {
      try {
        const info = data.city.trim()
          ? await fetchPrayerTimesInfo(data.city, data.country, data.calculationMethod, data.asrSchool, tomorrow)
          : data.latitude != null && data.longitude != null
            ? await fetchPrayerTimesByCoordsInfo(data.latitude, data.longitude, data.calculationMethod, data.asrSchool, tomorrow)
            : null;
        if (info && tomorrowFor.current === placeKey) setTomorrowTimes(info.times);
      } catch { /* hors ligne : message honnête affiché */ }
    })();
  }, [data, dayKey]);
  const splash = showSplash ? (
    <div
      className={`splash splash-${mushafTheme}${splashLeaving ? " splash-leaving" : ""}`}
      role="dialog"
      aria-label="اللهم صلِّ وسلِّم على نبينا محمد ﷺ"
      onClick={dismissSplash}
    >
      <div className="splash-inner">
        <img className="splash-logo" src={logoUrl} alt="RIFQ · رِفق" />
        <p className="splash-salawat" dir="rtl" lang="ar">
          اللهم صلِّ وسلِّم على نبينا محمد ﷺ
        </p>
        {t(lang, "splashSalawat") && (
          <p className="splash-salawat-tr" dir={dir}>
            {t(lang, "splashSalawat")}
          </p>
        )}
        <div className="splash-divider" aria-hidden="true">
          <span />
          <i>✦</i>
          <span />
        </div>
        <p className="splash-sadaqa" dir="rtl" lang="ar">
          هذا التطبيق صدقة جارية لعائلتي ولعائلتي فرحان والعيساوي
        </p>
        {t(lang, "splashSadaqa") && (
          <p className="splash-sadaqa-tr" dir={dir}>
            {t(lang, "splashSadaqa")}
          </p>
        )}
        <button
          type="button"
          className="splash-button"
          dir={dir}
          onClick={(e) => {
            e.stopPropagation();
            dismissSplash();
          }}
        >
          {t(lang, "splashContinue")}
        </button>
      </div>
    </div>
  ) : null;
  if (!data) return splash ?? <div className="loading">رِفق</div>;
  const tr = (key: keyof typeof translations.fr) => t(lang, key);
  const update = (patch: Partial<RifqData>) =>
    setData((d) => (d ? { ...d, ...patch } : d));
  // Reprogramme toutes les notifications depuis l'état donné, en annulant
  // d'abord les anciennes prière/adhan (ids 2000-3299) : éteindre un
  // rappel, changer de lieu ou de langue ne laisse jamais sonner un ancien
  // horaire, même en mode GPS sans ville et même si le rechargement échoue.
  const rescheduleAll = async (
    langOverride: Lang,
    reminders: RifqData["reminders"],
    adhan: RifqData["adhan"],
    promptPermission = false,
  ) => {
    await cancelPrayerNotifications();
    const granted = promptPermission
      ? await requestNotificationPermission()
      : await checkNotificationPermission();
    if (!granted) return;
    if (data.city.trim()) {
      const days = await fetchNextSevenDays(data.city, data.country, data.calculationMethod, data.asrSchool);
      if (days[1]) setTomorrowTimes(days[1].times);
      if (days[0]?.timezone) update({ prayerTimezone: days[0].timezone });
      await schedulePrayerReminders(langOverride, days, reminders, adhan, days[0]?.timezone ?? "");
    } else if (data.latitude != null && data.longitude != null) {
      const days = await fetchNextSevenDaysByCoords(data.latitude, data.longitude, data.calculationMethod, data.asrSchool);
      if (days[1]) setTomorrowTimes(days[1].times);
      if (days[0]?.timezone) update({ prayerTimezone: days[0].timezone });
      await schedulePrayerReminders(langOverride, days, reminders, adhan, days[0]?.timezone ?? "");
    } else {
      await scheduleDailyReminders(langOverride, reminders.morning, reminders.evening, reminders.daytime);
    }
    await refreshNotifStatus();
  };
  const cancelPrayerSoon = () => {
    if (cancelDebounce.current) window.clearTimeout(cancelDebounce.current);
    cancelDebounce.current = window.setTimeout(() => { void cancelPrayerNotifications(); }, 800);
  };
  // Changer la langue change TOUT : interface, hadiths, Coran, réglages,
  // et les notifications/adhan sont reprogrammés dans la nouvelle langue.
  const changeLanguage = (next: Lang) => {
    update({ language: next });
    setNotice("");
    void rescheduleAll(next, data.reminders, data.adhan).catch(() => {
      // Anciennes notifications déjà annulées ; reprogrammation au
      // prochain réglage ou à la prochaine ouverture.
    });
  };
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
      await refreshNotifStatus();
      if (!ok) { setNotice(tr("notificationsInfo")); return; }
      await sendTestNotification(lang, 60000);
      // Web : la notification de test part immédiatement (un navigateur ne
      // programme pas comme Android) ; le texte le dit honnêtement.
      setNotice(!Capacitor.isNativePlatform()
        ? (lang === "fr"
          ? "✓ Notification de test envoyée tout de suite : sur le web, elle ne peut pas être programmée pour plus tard ni sonner page fermée."
          : lang === "ar"
            ? "✓ أُرسل الإشعار التجريبي فوراً: على الويب لا يمكن برمجته لاحقاً ولا يرن والصفحة مغلقة."
            : "✓ Test notification sent immediately: on the web it cannot be scheduled for later or ring with the page closed.")
        : lang === "fr"
          ? "✓ Notification de test dans 1 minute : ferme Rifq et verrouille l'écran pour vérifier."
          : lang === "ar"
            ? "✓ إشعار تجريبي بعد دقيقة: أغلق التطبيق واقفل الشاشة للتحقق."
            : "✓ Test notification in 1 minute: close Rifq and lock the screen to check.");
      await refreshNotifStatus();
    } catch {
      setNotice(tr("notificationsInfo"));
    }
  };
  const allowExactAlarms = async () => {
    const exact = await requestExactAlarm();
    await refreshNotifStatus();
    setNotice(exact
      ? (lang === "fr" ? "✓ Alarmes exactes autorisées : l'adhan sonnera à l'heure exacte."
        : lang === "ar" ? "✓ المنبهات الدقيقة مسموحة."
        : "✓ Exact alarms allowed.")
      : (lang === "fr" ? "Autorise « Alarmes et rappels » pour Rifq dans l'écran Android qui s'ouvre, puis reviens ici."
        : lang === "ar" ? "اسمح بالمنبهات والتذكيرات للتطبيق في إعدادات أندرويد."
        : "Allow “Alarms & reminders” for Rifq in Android settings, then come back."));
  };
  const scheduleAll = async (days: { date: string; times: PrayerTimes; timezone?: string }[]) => {
    const anyReminder =
      data.reminders.beforePrayer ||
      data.reminders.afterPrayer ||
      data.reminders.morning ||
      data.reminders.evening ||
      data.reminders.daytime ||
      Object.values(data.adhan).some(Boolean);
    if (!anyReminder) {
      await cancelPrayerNotifications();
      await scheduleDailyReminders(lang, false, false, false);
      return;
    }
    const granted = await requestNotificationPermission();
    if (granted) await schedulePrayerReminders(lang, days, data.reminders, data.adhan, (days[0] as any)?.timezone ?? "");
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
    setTimes(null);
    await cancelPrayerNotifications();
    try {
      const info = useCoords
        ? await fetchPrayerTimesByCoordsInfo(data.latitude!, data.longitude!, data.calculationMethod, data.asrSchool)
        : await fetchPrayerTimesInfo(data.city, data.country, data.calculationMethod, data.asrSchool);
      setTimes(info.times);
      update({ prayerTimes: info.times, prayerTimesDate: today, prayerTimezone: info.timezone });
      const days = useCoords
        ? await fetchNextSevenDaysByCoords(data.latitude!, data.longitude!, data.calculationMethod, data.asrSchool)
        : await fetchNextSevenDays(data.city, data.country, data.calculationMethod, data.asrSchool);
      if (days[1]) setTomorrowTimes(days[1].times);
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
      const { latitude, longitude } = await getCurrentPosition(15000);
      setTimes(null);
      setTomorrowTimes(null);
      await cancelPrayerNotifications();
      update({ latitude, longitude, city: "", prayerTimes: null, prayerTimesDate: "", prayerTimezone: "" });
      const info = await fetchPrayerTimesByCoordsInfo(latitude, longitude, data.calculationMethod, data.asrSchool);
      setTimes(info.times);
      setData((d) => (d ? { ...d, latitude, longitude, city: "", prayerTimes: info.times, prayerTimesDate: today, prayerTimezone: info.timezone } : d));
      const days = await fetchNextSevenDaysByCoords(latitude, longitude, data.calculationMethod, data.asrSchool);
      if (days[1]) setTomorrowTimes(days[1].times);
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
    const ok = playAdhan(
      undefined,
      () => setAdhanPlaying(false),
      () => setNotice(
        lang === "fr"
          ? "Aucune voix arabe de synthèse vocale sur cet appareil : installe une voix arabe dans les réglages du téléphone. L'adhan est tenté avec la voix par défaut."
          : lang === "ar"
            ? "لا يوجد صوت عربي لتحويل النص إلى كلام في هذا الجهاز: ثبّت صوتاً عربياً في إعدادات الهاتف."
            : "No Arabic text-to-speech voice on this device: install an Arabic voice in your phone settings. The adhan is attempted with the default voice.",
      ),
    );
    setAdhanPlaying(ok);
    if (!ok) {
      setNotice(
        lang === "fr"
          ? "Synthèse vocale indisponible sur cet appareil."
          : lang === "ar"
            ? "تحويل النص إلى كلام غير متاح في هذا الجهاز."
            : "Text-to-speech is unavailable on this device.",
      );
    }
  };
  const openPage = async (
    n: number,
    dir: "next" | "prev" | "" = "",
    keepHizb?: number,
  ): Promise<QuranAyah[] | null> => {
    const target = Math.min(TOTAL_PAGES, Math.max(1, n));
    // Jeton de requête : seule la dernière navigation gagne, une réponse
    // lente d'une page précédente ne doit pas écraser la page actuelle.
    const token = ++quranNavToken.current;
    verseToken.current++;
    setSlideDir(dir);
    setSelectedAyah(null);
    setVerseDetail(null);
    setDetailError(false);
    setQuranLoading(true);
    try {
      const list = await fetchPage(target);
      if (token !== quranNavToken.current) return null;
      setPage(target);
      setAyahs(list);
      // Ne pas écraser le hizb demandé (grille des 60) par celui du
      // premier verset de la page, qui peut appartenir au hizb précédent.
      if (keepHizb != null) setHizb(keepHizb);
      else if (list.length) setHizb(Math.ceil(list[0].hizbQuarter / 4));
      update({
        lastPage: target,
        ...(keepHizb != null ? { lastHizb: keepHizb } : {}),
        ...(list.length
          ? { quranLastRead: { surah: list[0].surah, ayah: list[0].ayahInSurah, page: target, updatedAt: Date.now() } }
          : {}),
      });
      // Précharge les pages voisines pour un feuilletage fluide.
      if (target < TOTAL_PAGES) fetchPage(target + 1).catch(() => {});
      if (target > 1) fetchPage(target - 1).catch(() => {});
      return list;
    } catch {
      if (token !== quranNavToken.current) return null;
      setNotice(
        isLocalFileContext()
          ? lang === "fr"
            ? "Page bloquée dans cet aperçu de fichier local : l'aperçu empêche l'accès à internet. Ouvre rifq-web.html dans Chrome ou Safari, ou utilise le lien hébergé / l'application Android (les pages déjà lues restent en cache)."
            : lang === "ar"
              ? "الصفحة محظورة في معاينة الملف المحلي: افتح rifq-web.html في Chrome أو Safari أو استخدم الرابط المستضاف / تطبيق أندرويد."
              : "Page blocked in this local-file preview: open rifq-web.html in Chrome or Safari, or use the hosted link / Android app."
          : lang === "fr"
            ? "Impossible de charger cette page. Vérifie ta connexion (les pages déjà lues restent en cache)."
            : lang === "ar"
              ? "تعذر تحميل هذه الصفحة. تحقق من الاتصال."
              : "Could not load this page. Check your connection.",
        "library:quran",
      );
      return null;
    } finally {
      if (token === quranNavToken.current) setQuranLoading(false);
    }
  };
  const openHizb = async (n: number) => {
    setHizb(n);
    update({ lastHizb: n });
    setQuranLoading(true);
    try {
      await openPage(await firstPageOfHizb(n), "", n);
    } catch {
      setQuranLoading(false);
      setNotice(
        lang === "fr"
          ? "Impossible de charger ce hizb. Vérifie ta connexion."
          : lang === "ar"
            ? "تعذر تحميل هذا الحزب. تحقق من الاتصال."
            : "Could not load this hizb. Check your connection.",
        "library:quran",
      );
    }
  };
  // Feuilletage comme un livre arabe : glisser vers la droite = page suivante,
  // glisser vers la gauche = page précédente.
  const onPageTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onPageTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    touchStart.current = null;
    // Un glissement horizontal ne doit pas ouvrir la bulle du verset par
    // le click qui suit le relâchement du doigt.
    if (Math.abs(dx) > 40) suppressAyahClickUntil.current = Date.now() + 700;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx > 0 && page < TOTAL_PAGES) openPage(page + 1, "next");
    else if (dx < 0 && page > 1) openPage(page - 1, "prev");
  };
  const onPageTouchCancel = () => {
    touchStart.current = null;
  };
  const openVerse = async (ayah: QuranAyah, force = false) => {
    if (!force && Date.now() < suppressAyahClickUntil.current) return;
    const token = ++verseToken.current;
    // La bulle s'affiche immédiatement (chargement visible), jamais hors écran.
    setSelectedAyah(ayah);
    update({
      quranLastRead: { surah: ayah.surah, ayah: ayah.ayahInSurah, page: ayah.page, updatedAt: Date.now() },
    });
    setVerseDetail(null);
    setDetailError(false);
    setDetailLoading(true);
    try {
      const detail = await fetchVerseDetail(ayah.surah, ayah.ayahInSurah);
      if (token !== verseToken.current) return;
      setVerseDetail(detail);
      // Échec partiel : si le sens dans la langue affichée est vide, on
      // montre erreur + réessayer dans cette langue (les autres langues
      // présentes restent affichées si elles existent).
      const shown = lang === "fr" ? detail.fr : lang === "en" ? detail.en : detail.tafsirAr;
      if (!shown) setDetailError(true);
    } catch {
      if (token !== verseToken.current) return;
      setDetailError(true);
    } finally {
      if (token === verseToken.current) setDetailLoading(false);
    }
  };
  // Navigation directe : recherche, signets, reprise de lecture.
  const openQuranRef = async (surah: number, ayah: number | null, knownPage?: number) => {
    const startPage = knownPage ?? ((ayah == null || ayah === 1) ? surahMeta(surah)?.startPage : undefined);
    if (startPage != null) {
      // Page connue (index, signet, reprise) : ouvrir la page d'abord,
      // sans exiger un fetchAyah réseau. La bulle ne s'ouvre que si le
      // verset est résolu dans la page chargée (cache ou réseau).
      const pending = openPage(startPage);
      const token = quranNavToken.current;
      const list = await pending;
      if (!list || token !== quranNavToken.current) return;
      if (ayah) {
        const found = list.find((a) => a.surah === surah && a.ayahInSurah === ayah)
          ?? cachedPageAyahs(startPage)?.find((a) => a.surah === surah && a.ayahInSurah === ayah);
        if (found) {
          void openVerse(found);
          return;
        }
        // Verset pas sur cette page (signet ancien) : résolution réseau,
        // seulement si l'utilisateur n'a pas navigué ailleurs entre-temps.
        try {
          const target = await fetchAyah(surah, ayah);
          if (token !== quranNavToken.current) return;
          const list2 = await openPage(target.page);
          if (!list2) return;
          const found2 = list2.find((a) => a.number === target.number) ?? target;
          void openVerse(found2);
        } catch {
          if (token === quranNavToken.current) {
            setNotice(
              lang === "fr"
                ? "Page ouverte, mais ce verset précis n'a pas pu être chargé. Vérifie ta connexion."
                : lang === "ar"
                  ? "فُتحت الصفحة، لكن تعذر تحميل هذه الآية. تحقق من الاتصال."
                  : "Page opened, but this exact verse could not be loaded. Check your connection.",
              "library:quran",
            );
          }
        }
      }
      return;
    }
    // Page inconnue (recherche d'un verset précis) : résolution réseau,
    // protégée par jeton pour ne pas ouvrir une bulle fantôme après une
    // autre navigation.
    const token = ++quranNavToken.current;
    try {
      const target = await fetchAyah(surah, ayah ?? 1);
      if (token !== quranNavToken.current) return;
      const list = await openPage(target.page);
      if (!list || !ayah) return;
      const found = list.find((a) => a.number === target.number) ?? target;
      void openVerse(found);
    } catch {
      if (token !== quranNavToken.current) return;
      setNotice(
        lang === "fr"
          ? "Impossible d'ouvrir ce verset. Vérifie ta connexion."
          : lang === "ar"
            ? "تعذر فتح هذه الآية. تحقق من الاتصال."
            : "Could not open this verse. Check your connection.",
        "library:quran",
      );
    }
  };
  const isBookmarked = (ayah: QuranAyah) =>
    data.quranBookmarks.some((b) => b.surah === ayah.surah && b.ayah === ayah.ayahInSurah);
  const toggleBookmark = (ayah: QuranAyah) => {
    if (isBookmarked(ayah)) {
      update({
        quranBookmarks: data.quranBookmarks.filter(
          (b) => !(b.surah === ayah.surah && b.ayah === ayah.ayahInSurah),
        ),
      });
    } else {
      update({
        quranBookmarks: [
          {
            id: `${ayah.surah}:${ayah.ayahInSurah}`,
            surah: ayah.surah,
            ayah: ayah.ayahInSurah,
            page: ayah.page,
            surahNameAr: ayah.surahNameAr,
            surahNameEn: ayah.surahNameEn,
            createdAt: Date.now(),
          },
          ...data.quranBookmarks,
        ],
      });
    }
  };
  const visibleTimes =
    times ?? (data.prayerTimesDate === today ? data.prayerTimes : null);
  const upcoming = visibleTimes ? nextPrayer(visibleTimes) : null;
  const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const timezoneMismatch =
    !!data.prayerTimezone && !!deviceTimezone && data.prayerTimezone !== deviceTimezone;
  const timezoneWarning = timezoneMismatch
    ? lang === "fr"
      ? `Fuseau différent : les horaires affichés sont ceux de la ville choisie (${data.prayerTimezone}), ton téléphone est sur ${deviceTimezone}. Les notifications sont programmées dans le fuseau de la ville.`
      : lang === "ar"
        ? `منطقة زمنية مختلفة: المواقيت المعروضة هي مواقيت المدينة المختارة (${data.prayerTimezone})، وهاتفك على ${deviceTimezone}. الإشعارات مبرمجة بتوقيت المدينة.`
        : `Different time zone: displayed times are for the chosen city (${data.prayerTimezone}), your phone is on ${deviceTimezone}. Notifications are scheduled in the city's time zone.`
    : "";
  return (
    <main dir={dir} className="app-shell">
      {splash}
      <header className="topbar">
        <div className="brand">
          <img className="brand-mark" src={logoUrl} alt="RIFQ" />
          <div>
            <strong>{tr("appName")}</strong>
            <small>{tr("tagline")}</small>
          </div>
        </div>
        <select
          aria-label={tr("language")}
          value={lang}
          onChange={(e) => changeLanguage(e.target.value as Lang)}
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
                  lang === "ar" ? "ar-u-nu-latn" : lang === "en" ? "en-GB" : "fr-FR",
                  { weekday: "short", day: "numeric", month: "short" },
                )}
              </span>
            </div>
            <div className="prayer-list">
              {prayers.map((p, i) => (
                <div className="prayer-row" key={p}>
                  <div className="prayer-symbol">
                    {lang === "ar" ? ["ف", "ظ", "ع", "م", "ع"][i] : prayerNames[lang][p][0]}
                  </div>
                  <div className="prayer-name">
                    <strong>{prayerNames[lang][p]}</strong>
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
            {visibleTimes && upcoming && (
              <div className="soft-card next-prayer">
                <BellRing size={18} />
                <div>
                  <strong>
                    {lang === "fr"
                      ? `Prochaine prière : ${prayerNames[lang][upcoming.name]} à ${upcoming.time}`
                      : lang === "ar"
                        ? `الصلاة القادمة: ${prayerNames[lang][upcoming.name]} على ${upcoming.time}`
                        : `Next prayer: ${prayerNames[lang][upcoming.name]} at ${upcoming.time}`}
                  </strong>
                  <small>
                    {data.adhan[upcoming.name]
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
            {visibleTimes && !upcoming && (
              <div className="soft-card next-prayer">
                <BellRing size={18} />
                <div>
                  <strong>
                    {tomorrowTimes
                      ? lang === "fr"
                        ? `Prochaine prière : ${prayerNames[lang].Fajr} demain à ${tomorrowTimes.Fajr}`
                        : lang === "ar"
                          ? `الصلاة القادمة: ${prayerNames[lang].Fajr} غداً على ${tomorrowTimes.Fajr}`
                          : `Next prayer: ${prayerNames[lang].Fajr} tomorrow at ${tomorrowTimes.Fajr}`
                      : lang === "fr"
                        ? "Toutes les prières d'aujourd'hui sont passées. Les horaires de demain se chargeront avec une connexion."
                        : lang === "ar"
                          ? "انتهت صلوات اليوم. ستُحمّل مواقيت الغد عند توفر الاتصال."
                          : "All of today's prayers have passed. Tomorrow's times will load with a connection."}
                  </strong>
                  {tomorrowTimes && (
                    <small>
                      {data.adhan.Fajr
                        ? lang === "ar" ? "الأذان مفعّل لهذه الصلاة" : lang === "en" ? "Adhan enabled for this prayer" : "Adhan activé pour cette prière"
                        : lang === "ar" ? "الأذان متوقف لهذه الصلاة" : lang === "en" ? "Adhan off for this prayer" : "Adhan coupé pour cette prière"}
                    </small>
                  )}
                </div>
              </div>
            )}
            {timezoneWarning && <p className="notice">{timezoneWarning}</p>}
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
            <HijriCard lang={lang} dayKey={dayKey} />
            <Qibla
              lang={lang}
              city={data.city}
              country={data.country}
              latitude={data.latitude}
              longitude={data.longitude}
              onPosition={(latitude, longitude) => {
                setTimes(null);
                setTomorrowTimes(null);
                cancelPrayerSoon();
                update({ latitude, longitude, city: "", prayerTimes: null, prayerTimesDate: "", prayerTimezone: "" });
              }}
            />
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
                <p className="eyebrow">{lang === "ar" ? "أذكار الصباح والمساء" : lang === "en" ? "Morning & evening adhkar" : "Adhkâr du matin et du soir"}</p>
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
            <p className="eyebrow">{lang === "ar" ? "العلم والذكر" : lang === "en" ? "Knowledge & remembrance" : "Science et rappel"}</p>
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
                  if (!ayahs.length) openPage(page);
                }}
              >
                <BookMarked size={16} />
                {lang === "ar"
                  ? "القرآن الكريم · 60 حزباً"
                  : lang === "en"
                    ? "Quran · 60 hizb"
                    : "Coran · 60 hizb"}
              </button>
              <button
                className={libraryView === "sira" ? "selected" : ""}
                onClick={() => setLibraryView("sira")}
              >
                {lang === "ar" ? "💛 النبي ﷺ" : lang === "en" ? "💛 Prophet ﷺ" : "💛 Prophète ﷺ"}
              </button>
              <button
                className={libraryView === "quiz" ? "selected" : ""}
                onClick={() => setLibraryView("quiz")}
              >
                {lang === "ar" ? "🧒 مسابقة" : lang === "en" ? "🧒 Quiz" : "🧒 Quiz"}
              </button>
              <button
                className={libraryView === "games" ? "selected" : ""}
                onClick={() => setLibraryView("games")}
              >
                {lang === "ar" ? "🎮 ألعاب" : lang === "en" ? "🎮 Games" : "🎮 Jeux"}
              </button>
            </div>
            {libraryView === "sira" && <Sira lang={lang} />}
            {libraryView === "quiz" && <Quiz lang={lang} />}
            {libraryView === "games" && <Games lang={lang} />}
            {libraryView === "hadiths" && (
              <>
                <p className="muted">
                  {lang === "fr"
                    ? `${hadiths.length} hadiths authentiques avec recueil et numéro. Touche un hadith pour l’explication phrase par phrase dans ta langue (explication simplifiée du sens).`
                    : lang === "ar"
                      ? `${hadiths.length} حديثاً صحيحاً مع المصدر والرقم. اضغط على الحديث لعرض الشرح المبسط جملة جملة.`
                      : `${hadiths.length} authentic hadiths with collection and number. Tap a hadith for the phrase-by-phrase explanation in your language.`}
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
                        <strong>{lang === "ar" ? h.titleAr : lang === "en" ? (hadithI18n[h.id]?.titleEn ?? h.titleFr) : h.titleFr}</strong>
                        <span>{openHadith === h.id ? "−" : "+"}</span>
                      </button>
                      <p className="arabic" dir="rtl">
                        {h.arabic}
                      </p>
                      {lang !== "ar" && <p>{lang === "en" ? h.en : h.fr}</p>}
                      {openHadith === h.id && (
                        <div className="segments">
                          <p className="eyebrow">
                            {lang === "ar"
                              ? "الشرح المبسط جملة جملة"
                              : lang === "en"
                                ? "Phrase-by-phrase explanation"
                                : "Explication phrase par phrase"}
                          </p>
                          {h.segments.map((seg, i) => (
                            <div className="segment" key={i}>
                              <p className="arabic segment-ar" dir="rtl">
                                {seg.ar}
                              </p>
                              {lang === "fr" && (
                                <>
                                  <p className="segment-fr">{seg.fr}</p>
                                  <p className="segment-explain-fr">{seg.explainFr}</p>
                                </>
                              )}
                              {lang === "en" && (
                                <>
                                  <p className="segment-fr">
                                    {hadithI18n[h.id]?.segments[i]?.en ?? seg.fr}
                                  </p>
                                  <p className="segment-explain-fr">
                                    {hadithI18n[h.id]?.segments[i]?.explainEn ?? seg.explainFr}
                                  </p>
                                </>
                              )}
                              {lang === "ar" && (
                                <p dir="rtl" className="segment-explain-ar">
                                  {seg.explainAr}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      <small>
                        {tr("source")} :{" "}
                        <a href={h.sourceUrl} target="_blank" rel="noreferrer">
                          {lang === "ar"
                            ? (hadithI18n[h.id]?.sourceAr ?? h.source)
                            : lang === "en"
                              ? (hadithI18n[h.id]?.sourceEn ?? h.source)
                              : h.source}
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
                    ? "Le Coran complet en 60 hizb, comme un vrai mushaf : glisse vers la droite pour la page suivante, vers la gauche pour revenir. Touche un verset, son sens s'affiche en bulle dans ta langue."
                    : lang === "ar"
                      ? "القرآن الكريم كاملاً في ستين حزباً، كمصحف حقيقي: اسحب يميناً للصفحة التالية ويساراً للسابقة. اضغط على أي آية فيظهر معناها في فقاعة مع التفسير الميسر."
                      : "The complete Quran in 60 hizb, like a real mushaf: swipe right for the next page, left to go back. Tap any verse and its meaning appears in a bubble in your language."}
                </p>
                <SurahIndex lang={lang} onOpen={(s, a, pg) => openQuranRef(s, a, pg)} />
                <QuranSearch lang={lang} onOpen={(s, a) => openQuranRef(s, a)} />
                <QuranBookmarks
                  lang={lang}
                  bookmarks={data.quranBookmarks}
                  lastRead={data.quranLastRead}
                  onOpen={(s, a, pg) => openQuranRef(s, a, pg)}
                  onRemove={(id) =>
                    update({ quranBookmarks: data.quranBookmarks.filter((b) => b.id !== id) })
                  }
                />
                <RamadanProgram
                  lang={lang}
                  plan={data.ramadan}
                  onChange={(ramadan) => update({ ramadan })}
                  onOpenPage={(n) => openPage(n)}
                />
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
                  <button disabled={page >= TOTAL_PAGES} onClick={() => openPage(page + 1, "next")}>
                    {lang === "ar" ? "الصفحة التالية ←" : lang === "en" ? "← Next page" : "← Page suivante"}
                  </button>
                  <strong>
                    {lang === "ar"
                      ? `الحزب ${hizb} · صفحة ${page} / ${TOTAL_PAGES}`
                      : `Hizb ${hizb} · Page ${page} / ${TOTAL_PAGES}`}
                  </strong>
                  <button disabled={page <= 1} onClick={() => openPage(page - 1, "prev")}>
                    {lang === "ar" ? "→ الصفحة السابقة" : lang === "en" ? "Previous page →" : "Page précédente →"}
                  </button>
                </div>
                <div className="mushaf-tools">
                  <button
                    className="chip"
                    onClick={() =>
                      setMushafTheme(mushafTheme === "morning" ? "evening" : "morning")
                    }
                  >
                    {mushafTheme === "morning"
                      ? lang === "ar"
                        ? "🌙 ألوان المساء"
                        : lang === "en"
                          ? "🌙 Evening colors"
                          : "🌙 Couleurs du soir"
                      : lang === "ar"
                        ? "☀️ ألوان الصباح"
                        : lang === "en"
                          ? "☀️ Morning colors"
                          : "☀️ Couleurs du matin"}
                  </button>
                </div>
                {quranLoading && ayahs.length === 0 && (
                  <p className="notice">
                    {lang === "ar" ? "جارٍ التحميل…" : lang === "en" ? "Loading…" : "Chargement de la page…"}
                  </p>
                )}
                {ayahs.length > 0 && (
                  <div
                    key={page}
                    className={`mushaf mushaf-${mushafTheme} ${slideDir ? `slide-${slideDir}` : ""}`}
                    dir="rtl"
                    onTouchStart={onPageTouchStart}
                    onTouchEnd={onPageTouchEnd}
                    onTouchCancel={onPageTouchCancel}
                  >
                    <div className="mushaf-head">
                      <span>{JUZ_NAMES_AR[ayahs[0].juz - 1] ?? ""}</span>
                      <span>{ayahs[0].surahNameAr}</span>
                    </div>
                    <div className="mushaf-text">
                      {ayahs.map((ayah, ayahIndex) => {
                        const surahStart = ayah.ayahInSurah === 1;
                        // La basmala est incluse au début du verset 1 par l'API
                        // (sauf sourates 1 et 9) : on l'affiche en ligne séparée
                        // comme dans le mushaf, sans la répéter dans le texte.
                        const BASMALA = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
                        const showBasmala =
                          surahStart && ayah.surah !== 1 && ayah.surah !== 9;
                        const text =
                          showBasmala && ayah.text.startsWith(BASMALA)
                            ? ayah.text.slice(BASMALA.length).trim()
                            : ayah.text;
                        // Marqueur aussi au premier verset de la page,
                        // pour savoir dans quel quart de hizb on se trouve.
                        const quarterStart =
                          ayahIndex === 0 ||
                          ayah.hizbQuarter !== ayahs[ayahIndex - 1].hizbQuarter;
                        const quarterLabel =
                          ayah.hizbQuarter % 4 === 1
                            ? "بداية الحزب"
                            : ayah.hizbQuarter % 4 === 2
                              ? "ربع الحزب"
                              : ayah.hizbQuarter % 4 === 3
                                ? "نصف الحزب"
                                : "ثلاثة أرباع الحزب";
                        return (
                          <span key={ayah.number}>
                            {quarterStart && (
                              <span className="hizb-marker" aria-label={quarterLabel}>
                                <span aria-hidden="true">۞</span> {quarterLabel}
                              </span>
                            )}
                            {surahStart && (
                              <span className="surah-banner">
                                <span className="banner-orn" aria-hidden="true" />
                                <span className="banner-name">{ayah.surahNameAr}</span>
                                <span className="banner-orn" aria-hidden="true" />
                              </span>
                            )}
                            {showBasmala && <span className="basmala">{BASMALA}</span>}
                            <button
                              className={
                                selectedAyah?.number === ayah.number
                                  ? "ayah selected"
                                  : "ayah"
                              }
                              onClick={() => openVerse(ayah)}
                              aria-label={`${ayah.surahNameEn} ${ayah.surah}:${ayah.ayahInSurah}`}
                            >
                              {text}
                              <span className="ayah-medallion">
                                {ayah.ayahInSurah}
                              </span>
                            </button>{" "}
                          </span>
                        );
                      })}
                    </div>
                    <div className="mushaf-foot"><span className="page-medallion">{page}</span></div>
                  </div>
                )}
                {selectedAyah && (
                  <div
                    className="verse-bubble-backdrop"
                    onClick={() => {
                      verseToken.current++;
                      setSelectedAyah(null);
                      setVerseDetail(null);
                      setDetailError(false);
                    }}
                  >
                    <article
                      className="verse-bubble"
                      aria-live="polite"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="verse-bubble-tail" aria-hidden="true">💭</div>
                      <div className="verse-detail-head">
                        <strong>
                          {selectedAyah.surahNameAr}
                          {lang !== "ar" ? ` · ${selectedAyah.surahNameEn}` : ""}{" "}
                          {selectedAyah.surah}:{selectedAyah.ayahInSurah}
                        </strong>
                        <button
                          onClick={() => {
                            verseToken.current++;
                            setSelectedAyah(null);
                            setVerseDetail(null);
                            setDetailError(false);
                          }}
                          aria-label="Fermer"
                        >
                          <X size={17} />
                        </button>
                      </div>
                      <p className="arabic" dir="rtl">
                        {selectedAyah.text}
                      </p>
                      <div className="quran-controls">
                        <button
                          className={isBookmarked(selectedAyah) ? "chip selected" : "chip"}
                          onClick={() => toggleBookmark(selectedAyah)}
                        >
                          {isBookmarked(selectedAyah) ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}{" "}
                          {lang === "ar" ? "علامة" : lang === "en" ? "Bookmark" : "Signet"}
                        </button>
                      </div>
                      {detailLoading && (
                        <p className="muted">
                          {lang === "ar"
                            ? "جارٍ تحميل المعنى…"
                            : lang === "en"
                              ? "Loading the meaning…"
                              : "Chargement du sens…"}
                        </p>
                      )}
                      {detailError && !detailLoading && (
                        <>
                          <p className="notice">
                            {lang === "ar"
                              ? "تعذر تحميل المعنى. تحقق من الاتصال ثم حاول مرة أخرى."
                              : lang === "en"
                                ? "Could not load the meaning. Check your connection and try again."
                                : "Impossible de charger le sens. Vérifie ta connexion puis réessaie."}
                          </p>
                          <button
                            className="primary-button"
                            onClick={() => openVerse(selectedAyah, true)}
                          >
                            {lang === "ar" ? "إعادة المحاولة" : lang === "en" ? "Try again" : "Réessayer"}
                          </button>
                        </>
                      )}
                      {verseDetail && !detailLoading && (
                        <>
                          {lang === "fr" && verseDetail.fr && (
                            <>
                              <h3>🇫🇷 Sens en français</h3>
                              <p>{verseDetail.fr}</p>
                              {verseDetail.frFootnotes && (
                                <>
                                  <h4>Explication dans le contexte (notes QuranEnc)</h4>
                                  <p className="footnotes">{verseDetail.frFootnotes}</p>
                                </>
                              )}
                            </>
                          )}
                          {lang === "en" && verseDetail.en && (
                            <>
                              <h3>🇬🇧 Meaning in English</h3>
                              <p>{verseDetail.en}</p>
                              {verseDetail.enFootnotes && (
                                <>
                                  <h4>Explanation in context (QuranEnc footnotes)</h4>
                                  <p className="footnotes">{verseDetail.enFootnotes}</p>
                                </>
                              )}
                            </>
                          )}
                          {lang === "ar" && verseDetail.tafsirAr && (
                            <>
                              <h3 dir="rtl">التفسير الميسر</h3>
                              <p dir="rtl" className="tafsir-ar">
                                {verseDetail.tafsirAr}
                              </p>
                            </>
                          )}
                          {lang !== "ar" && (
                            <p className="muted">
                              {lang === "en"
                                ? "There is no complete rights-free tafsir in English for all 6236 verses: the app shows the complete translation with its official footnotes, without inventing any explanation."
                                : "Il n’existe pas de tafsir complet libre de droits en français pour les 6236 versets : l’application affiche la traduction complète avec ses notes officielles, sans inventer d’explication."}
                            </p>
                          )}
                        </>
                      )}
                    </article>
                  </div>
                )}
                <p className="muted sources-note">
                  {lang === "ar"
                    ? "النص العربي: مشروع تنزيل / مجمع الملك فهد عبر AlQuran Cloud. التفسير الميسر: مجمع الملك فهد."
                    : lang === "en"
                      ? `${QURAN_SOURCES.arabic} ${QURAN_SOURCES.english}`
                      : `${QURAN_SOURCES.arabic} ${QURAN_SOURCES.french}`}
                </p>
              </>
            )}
          </section>
        )}
        {tab === "tasbih" && (
          <section className="tasbih-page">
            <p className="eyebrow">{lang === "ar" ? "سُبْحَانَ اللَّهِ" : "SubḥānAllāh"}</p>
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
                onChange={(e) => changeLanguage(e.target.value as Lang)}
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
                onChange={(e) => {
                  setTimes(null);
                  setTomorrowTimes(null);
                  cancelPrayerSoon();
                  update({
                    city: e.target.value,
                    prayerTimes: null,
                    prayerTimesDate: "",
                    prayerTimezone: "",
                  });
                }}
              />
              <label className="field-label">
                {lang === "fr" ? "Pays" : lang === "ar" ? "الدولة" : "Country"}
              </label>
              <input
                className="wide-select"
                value={data.country}
                onChange={(e) => {
                  setTimes(null);
                  setTomorrowTimes(null);
                  cancelPrayerSoon();
                  update({
                    country: e.target.value,
                    prayerTimes: null,
                    prayerTimesDate: "",
                    prayerTimezone: "",
                  });
                }}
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
                onChange={(e) => {
                  setTimes(null);
                  setTomorrowTimes(null);
                  void cancelPrayerNotifications();
                  update({
                    calculationMethod: Number(e.target.value),
                    prayerTimes: null,
                    prayerTimesDate: "",
                    prayerTimezone: "",
                  });
                }}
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
                onChange={(e) => {
                  setTimes(null);
                  setTomorrowTimes(null);
                  void cancelPrayerNotifications();
                  update({
                    asrSchool: Number(e.target.value),
                    prayerTimes: null,
                    prayerTimesDate: "",
                    prayerTimezone: "",
                  });
                }}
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
              {timezoneWarning && <p className="notice">{timezoneWarning}</p>}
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
                    <Volume2 size={15} /> {prayerNames[lang][name]}
                    {visibleTimes?.[name] ? ` · ${visibleTimes[name]}` : ""}
                  </span>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={data.adhan[name]}
                      onChange={(e) => {
                        const adhan = { ...data.adhan, [name]: e.target.checked };
                        update({ adhan });
                        void rescheduleAll(lang, data.reminders, adhan, e.target.checked).catch(() => {
                          setNotice(tr("notificationsInfo"));
                        });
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
                        // Avant/après prière éteints, mode GPS inclus :
                        // rescheduleAll annule d'abord les anciennes
                        // notifications prière/adhan, puis reprogramme.
                        void rescheduleAll(lang, reminders, data.adhan, e.target.checked).catch(() => {
                          setNotice(tr("notificationsInfo"));
                        });
                      }}
                    />
                    <span />
                  </label>
                </div>
              ))}
              <button className="primary-button" onClick={notify}>
                {tr("permission")} · {!Capacitor.isNativePlatform()
                  ? lang === "fr" ? "test immédiat (web)" : lang === "ar" ? "تجربة فورية (ويب)" : "immediate test (web)"
                  : lang === "fr" ? "test dans 1 minute" : lang === "ar" ? "تجربة بعد دقيقة" : "test in 1 minute"}
              </button>
              <button className="primary-button secondary-button" onClick={allowExactAlarms}>
                <BellRing size={16} />{" "}
                {lang === "fr" ? "Autoriser les alarmes exactes" : lang === "ar" ? "السماح بالمنبهات الدقيقة" : "Allow exact alarms"}
              </button>
              <button className="primary-button secondary-button" onClick={refreshNotifStatus}>
                {lang === "fr" ? "Vérifier l'état des notifications" : lang === "ar" ? "التحقق من حالة الإشعارات" : "Check notification status"}
              </button>
              <p className="muted">
                {lang === "fr" ? "Notifications" : lang === "ar" ? "الإشعارات" : "Notifications"} :{" "}
                {notifStatus.granted === null ? "…" : notifStatus.granted ? "✓" : "✗"} ·{" "}
                {lang === "fr" ? "Alarmes exactes" : lang === "ar" ? "المنبهات الدقيقة" : "Exact alarms"} :{" "}
                {notifStatus.exact === null ? "…" : notifStatus.exact ? "✓" : "✗"} ·{" "}
                {lang === "fr" ? "Programmées" : lang === "ar" ? "المبرمجة" : "Scheduled"} :{" "}
                {notifStatus.pending ?? "…"}
              </p>
              <p className="muted">
                {lang === "fr"
                  ? "Sur ton POCO, pour que l'adhan et les rappels sonnent toujours : 1) Réglages → Applications → Rifq → Notifications : autoriser. 2) Réglages → Applications → Rifq → Batterie : « Sans restriction » (retirer l'optimisation de batterie). 3) Bouton « Autoriser les alarmes exactes » ci-dessus. 4) Si l'adhan prononcé reste muet : Réglages → Synthèse vocale → installer une voix arabe. En arrière-plan, c'est le son de notification qui sonne à l'heure exacte ; l'adhan prononcé complet joue quand Rifq est ouverte."
                  : lang === "ar"
                    ? "لكي يعمل الأذان والتذكيرات دائماً: 1) الإعدادات ← التطبيقات ← رِفق ← الإشعارات: السماح. 2) البطارية: «بدون قيود». 3) زر السماح بالمنبهات الدقيقة أعلاه. 4) إذا بقي الأذان المنطوق صامتاً: ثبّت صوتاً عربياً في إعدادات تحويل النص إلى كلام. في الخلفية يرن صوت الإشعار في الوقت تماماً؛ والأذان المنطوق الكامل يعمل عند فتح التطبيق."
                    : "On your POCO, so adhan and reminders always ring: 1) Settings → Apps → Rifq → Notifications: allow. 2) Settings → Apps → Rifq → Battery: “Unrestricted”. 3) “Allow exact alarms” button above. 4) If the spoken adhan is silent: install an Arabic text-to-speech voice. In the background the notification sound rings at the exact time; the full spoken adhan plays when Rifq is open."}
              </p>
              <p className="muted">{tr("notificationsInfo")}</p>
            </div>
            <div className="soft-card">
              <p>{tr("saved")}</p>
              <small>{tr("installNote")}</small>
            </div>
          </section>
        )}
        {notice && notice.scope === noticeScope && (
          <p className="notice" onClick={() => setNotice("")}>
            {notice.text}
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
      {lang !== "ar" && <p className="translit">{item.transliteration}</p>}
      <p>{item[lang]}</p>
      <small>
        {lang === "ar" ? "المصدر" : "Source"} :{" "}
        <a href={item.sourceUrl} target="_blank" rel="noreferrer">
          {lang === "ar"
            ? (adhkarSourceI18n[item.id]?.sourceAr ?? item.source)
            : lang === "en"
              ? (adhkarSourceI18n[item.id]?.sourceEn ?? item.source)
              : item.source}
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
