// Calendrier hégirien : conversion Umm al-Qura via Intl (calendrier
// « islamic-umalqura » intégré aux navigateurs et à Android), donc
// disponible hors ligne, sans clé ni serveur. Les dates religieuses
// dépendent de l'observation de la lune selon les pays et peuvent varier
// d'un jour : l'interface le mentionne toujours.
import type { Lang } from "./types";

export interface HijriDate {
  day: number;
  month: number; // 1..12
  year: number;
}

export const HIJRI_MONTHS: Record<Lang, string[]> = {
  fr: [
    "Mouharram", "Safar", "Rabi' al-awwal", "Rabi' ath-thani",
    "Joumada al-oula", "Joumada ath-thania", "Rajab", "Cha'ban",
    "Ramadan", "Chawwal", "Dhou al-qi'da", "Dhou al-hijja",
  ],
  en: [
    "Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Thani",
    "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Sha'ban",
    "Ramadan", "Shawwal", "Dhu al-Qi'dah", "Dhu al-Hijjah",
  ],
  ar: [
    "محرم", "صفر", "ربيع الأول", "ربيع الآخر",
    "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان",
    "رمضان", "شوال", "ذو القعدة", "ذو الحجة",
  ],
};

let formatter: Intl.DateTimeFormat | null = null;
try {
  formatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
} catch {
  formatter = null; // moteur sans calendrier islamique : repli honnête (null)
}

export function hijriOf(date: Date): HijriDate | null {
  try {
    if (!formatter) return null;
    const parts = formatter.formatToParts(date);
    const get = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value);
    const day = get("day");
    const month = get("month");
    const year = get("year");
    if (!day || !month || !year) return null;
    return { day, month, year };
  } catch {
    return null;
  }
}

export function formatHijri(h: HijriDate, lang: Lang): string {
  const month = HIJRI_MONTHS[lang][h.month - 1] ?? "";
  // Chiffres occidentaux 1234567890 partout, même en arabe (demande de Reda).
  if (lang === "ar") return `${h.day} ${month} ${h.year} هـ`;
  return lang === "fr"
    ? `${h.day} ${month} ${h.year} de l'Hégire`
    : `${h.day} ${month} ${h.year} AH`;
}

export interface IslamicEvent {
  month: number;
  day: number;
  name: Record<Lang, string>;
  note?: Record<Lang, string>;
}

// Grandes dates selon les usages répandus. Mawlid et Isra/Mi'raj sont
// observés par beaucoup de musulmans, pas par tous : libellés neutres.
export const ISLAMIC_EVENTS: IslamicEvent[] = [
  { month: 1, day: 1, name: { fr: "Nouvel an hégirien", en: "Islamic New Year", ar: "رأس السنة الهجرية" } },
  { month: 1, day: 10, name: { fr: "Achoura", en: "Ashura", ar: "عاشوراء" } },
  { month: 3, day: 12, name: { fr: "Mawlid (naissance du Prophète ﷺ)", en: "Mawlid (Prophet's ﷺ birth)", ar: "المولد النبوي" } },
  { month: 7, day: 27, name: { fr: "Isra et Mi'raj", en: "Isra and Mi'raj", ar: "الإسراء والمعراج" } },
  { month: 8, day: 15, name: { fr: "Mi-Cha'ban", en: "Mid-Sha'ban", ar: "النصف من شعبان" } },
  { month: 9, day: 1, name: { fr: "Début du Ramadan", en: "Start of Ramadan", ar: "بداية رمضان" } },
  {
    month: 9, day: 27,
    name: { fr: "Laylat al-Qadr (nuit du Destin)", en: "Laylat al-Qadr (Night of Decree)", ar: "ليلة القدر" },
    note: {
      fr: "à chercher dans les nuits impaires des dix dernières nuits",
      en: "to be sought in the odd nights of the last ten nights",
      ar: "تُتحرّى في الليالي الوتر من العشر الأواخر",
    },
  },
  { month: 10, day: 1, name: { fr: "Aïd al-Fitr", en: "Eid al-Fitr", ar: "عيد الفطر" } },
  { month: 12, day: 9, name: { fr: "Jour de Arafat", en: "Day of Arafah", ar: "يوم عرفة" } },
  { month: 12, day: 10, name: { fr: "Aïd al-Adha", en: "Eid al-Adha", ar: "عيد الأضحى" } },
];

export interface UpcomingEvent {
  event: IslamicEvent;
  date: Date;
  hijri: HijriDate;
  daysLeft: number;
}

/** Prochaines grandes dates dans les 400 jours, calculées localement. */
export function upcomingEvents(from: Date = new Date(), count = 6): UpcomingEvent[] {
  const found: UpcomingEvent[] = [];
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let offset = 0; offset < 400 && found.length < count; offset++) {
    // Jours calendaires locaux (pas offset*86400000 ms) : aux changements
    // d'heure (DST), un jour fait 23 h ou 25 h et l'ajout en millisecondes
    // décalerait la date, avec doublon ou saut possible.
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
    const h = hijriOf(date);
    if (!h) continue;
    const event = ISLAMIC_EVENTS.find((e) => e.month === h.month && e.day === h.day);
    if (event) found.push({ event, date, hijri: h, daysLeft: offset });
  }
  return found;
}
