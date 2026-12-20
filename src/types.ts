export type Lang = "fr" | "en" | "ar";
export type PrayerStatus = "done" | "late" | "pending";
export type PrayerName = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
export type PrayerDay = Record<PrayerName, PrayerStatus>;
export type PrayerTimes = Record<PrayerName, string>;
export interface RifqData {
  language: Lang;
  prayerDays: Record<string, PrayerDay>;
  dhikrCounts: Record<string, number>;
  tasbihCount: number;
  tasbihPhrase: string;
  tasbihGoal: number | null;
  easyMode: boolean;
  easyTarget: number;
  city: string;
  country: string;
  calculationMethod: number;
  asrSchool: number;
  prayerTimes: PrayerTimes | null;
  prayerTimesDate: string;
  reminders: { morning: boolean; evening: boolean; beforePrayer: boolean; afterPrayer: boolean; daytime: boolean };
  // Adhan audible à l'heure exacte, activable prière par prière.
  adhan: Record<PrayerName, boolean>;
  latitude: number | null;
  longitude: number | null;
  lastHizb: number;
  lastPage: number;
}
