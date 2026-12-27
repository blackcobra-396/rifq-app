import { Preferences } from "@capacitor/preferences";
import { Capacitor } from "@capacitor/core";
import type { RifqData, PrayerDay } from "./types";
const KEY = "rifq-data-v2";
const defaults: RifqData = {
 language:"fr", prayerDays:{}, dhikrCounts:{}, tasbihCount:0, tasbihPhrase:"SubhanAllah", tasbihGoal:33,
 easyMode:false, easyTarget:1, city:"", country:"France", calculationMethod:12, asrSchool:0, prayerTimes:null, prayerTimesDate:"", prayerTimezone:"",
 reminders:{morning:false,evening:false,beforePrayer:false,afterPrayer:false,daytime:false},
 adhan:{Fajr:true,Dhuhr:true,Asr:true,Maghrib:true,Isha:true},
 latitude:null, longitude:null, lastHizb:1, lastPage:1,
 quranBookmarks:[], quranLastRead:null,
 ramadan:{startDate:"",pagesRead:0,reminder:false,anchorDate:"",anchorStart:0,anchorTarget:0,sessionsDone:[false,false,false,false,false]}
};
export const todayKey = () => {
 const d = new Date();
 return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
export function emptyDay(): PrayerDay {
 return {Fajr:"pending",Dhuhr:"pending",Asr:"pending",Maghrib:"pending",Isha:"pending"};
}
export async function loadData(): Promise<RifqData> {
 try {
  let raw = Capacitor.isNativePlatform() ? (await Preferences.get({key:KEY})).value : localStorage.getItem(KEY);
  if (!raw) raw = Capacitor.isNativePlatform() ? (await Preferences.get({key:"rifq-data-v1"})).value : localStorage.getItem("rifq-data-v1");
  if (!raw) return defaults;
  const parsedRaw = JSON.parse(raw) as Record<string, unknown>;
  // Ne garder que les réglages connus : les anciens réglages retirés de
  // l'application disparaissent ainsi des données au prochain enregistrement.
  const parsed = Object.fromEntries(
    Object.entries(parsedRaw).filter(([key]) => key in defaults),
  ) as Partial<RifqData>;
  return {...defaults,...parsed, reminders:{...defaults.reminders,...parsed.reminders}, adhan:{...defaults.adhan,...parsed.adhan}, ramadan:{...defaults.ramadan,...parsed.ramadan}, prayerDays:parsed.prayerDays??{}, dhikrCounts:parsed.dhikrCounts??{}, quranBookmarks:Array.isArray(parsed.quranBookmarks)?parsed.quranBookmarks:[], quranLastRead:parsed.quranLastRead??null};
 } catch { return defaults; }
}
export async function saveData(data:RifqData) {
 try {
  const raw=JSON.stringify(data);
  if(Capacitor.isNativePlatform()) await Preferences.set({key:KEY,value:raw});
  else localStorage.setItem(KEY,raw);
 } catch { /* stockage plein ou bloqué (Safari privé…) : l'app continue en mémoire */ }
}
