import type { PrayerTimes } from "./types";

// Horaires de prière (programmation adhan/rappels sur 14 jours) : API AlAdhan (api.aladhan.com), méthode de calcul
// configurable. Par défaut : méthode 12 = UOIF (Union des organisations
// islamiques de France), école Asr standard. Deux entrées possibles :
// ville/pays, ou coordonnées GPS (géolocalisation de l'appareil).
export const prayerNames = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function apiDate(date = new Date()) {
  return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
}

export interface PrayerTimesInfo {
  times: PrayerTimes;
  timezone: string; // meta.timezone AlAdhan (fuseau de la ville), "" si absent
}

function parseTimings(json: any): PrayerTimes {
  return parseTimingsInfo(json).times;
}

function parseTimingsInfo(json: any): PrayerTimesInfo {
  if (json.code !== 200 || !json.data?.timings) throw new Error("PRAYER_DATA_INVALID");
  const t = json.data.timings;
  const clean = (value: string) => String(value).match(/\d{1,2}:\d{2}/)?.[0] ?? "";
  const result: PrayerTimes = {
    Fajr: clean(t.Fajr),
    Dhuhr: clean(t.Dhuhr),
    Asr: clean(t.Asr),
    Maghrib: clean(t.Maghrib),
    Isha: clean(t.Isha),
  };
  if (Object.values(result).some((v) => !v)) throw new Error("PRAYER_DATA_INVALID");
  return { times: result, timezone: String(json.data?.meta?.timezone ?? "") };
}

export async function fetchPrayerTimes(
  city: string,
  country: string,
  method: number,
  school: number,
  date = new Date(),
): Promise<PrayerTimes> {
  return (await fetchPrayerTimesInfo(city, country, method, school, date)).times;
}

export async function fetchPrayerTimesInfo(
  city: string,
  country: string,
  method: number,
  school: number,
  date = new Date(),
): Promise<PrayerTimesInfo> {
  if (!city.trim() || !country.trim()) throw new Error("CITY_REQUIRED");
  const url = new URL(`https://api.aladhan.com/v1/timingsByCity/${apiDate(date)}`);
  url.searchParams.set("city", city.trim());
  url.searchParams.set("country", country.trim());
  url.searchParams.set("method", String(method));
  url.searchParams.set("school", String(school));
  const response = await fetch(url.toString());
  if (!response.ok) throw new Error("PRAYER_API_UNAVAILABLE");
  return parseTimingsInfo(await response.json());
}

export async function fetchPrayerTimesByCoords(
  latitude: number,
  longitude: number,
  method: number,
  school: number,
  date = new Date(),
): Promise<PrayerTimes> {
  return (await fetchPrayerTimesByCoordsInfo(latitude, longitude, method, school, date)).times;
}

export async function fetchPrayerTimesByCoordsInfo(
  latitude: number,
  longitude: number,
  method: number,
  school: number,
  date = new Date(),
): Promise<PrayerTimesInfo> {
  const url = new URL(`https://api.aladhan.com/v1/timings/${apiDate(date)}`);
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("method", String(method));
  url.searchParams.set("school", String(school));
  const response = await fetch(url.toString());
  if (!response.ok) throw new Error("PRAYER_API_UNAVAILABLE");
  return parseTimingsInfo(await response.json());
}

export type PrayerDayTimes = { date: string; times: PrayerTimes; timezone?: string };

export async function fetchNextSevenDays(
  city: string,
  country: string,
  method: number,
  school: number,
): Promise<PrayerDayTimes[]> {
  return Promise.all(
    Array.from({ length: 14 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() + i);
      return fetchPrayerTimesInfo(city, country, method, school, date).then((info) => ({
        date: localDateKey(date),
        times: info.times,
        timezone: info.timezone,
      }));
    }),
  );
}

export async function fetchNextSevenDaysByCoords(
  latitude: number,
  longitude: number,
  method: number,
  school: number,
): Promise<PrayerDayTimes[]> {
  return Promise.all(
    Array.from({ length: 14 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() + i);
      return fetchPrayerTimesByCoordsInfo(latitude, longitude, method, school, date).then(
        (info) => ({ date: localDateKey(date), times: info.times, timezone: info.timezone }),
      );
    }),
  );
}

/** Prochaine prière du jour (ou null si toutes sont passées). */
export function nextPrayer(times: PrayerTimes, now = new Date()) {
  for (const name of prayerNames) {
    const [h, m] = times[name].split(":").map(Number);
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
    if (at.getTime() > now.getTime()) return { name, at, time: times[name] };
  }
  return null;
}
