import type { PrayerTimes } from "./types";
export const prayerNames = ["Fajr","Dhuhr","Asr","Maghrib","Isha"] as const;
export function localDateKey(date = new Date()) {
 return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
export function apiDate(date = new Date()) {
 return `${String(date.getDate()).padStart(2,"0")}-${String(date.getMonth()+1).padStart(2,"0")}-${date.getFullYear()}`;
}
export async function fetchPrayerTimes(city:string,country:string,method:number,school:number,date=new Date()):Promise<PrayerTimes>{
 if(!city.trim() || !country.trim()) throw new Error("CITY_REQUIRED");
 const url = new URL(`https://api.aladhan.com/v1/timingsByCity/${apiDate(date)}`);
 url.searchParams.set("city",city.trim()); url.searchParams.set("country",country.trim());
 url.searchParams.set("method",String(method)); url.searchParams.set("school",String(school));
 const response = await fetch(url.toString());
 if(!response.ok) throw new Error("PRAYER_API_UNAVAILABLE");
 const json = await response.json();
 if(json.code !== 200 || !json.data?.timings) throw new Error("PRAYER_DATA_INVALID");
 const t = json.data.timings;
 const clean = (value:string) => String(value).match(/\d{1,2}:\d{2}/)?.[0] ?? "";
 const result:PrayerTimes = {Fajr:clean(t.Fajr),Dhuhr:clean(t.Dhuhr),Asr:clean(t.Asr),Maghrib:clean(t.Maghrib),Isha:clean(t.Isha)};
 if(Object.values(result).some(v=>!v)) throw new Error("PRAYER_DATA_INVALID");
 return result;
}
export async function fetchNextSevenDays(city:string,country:string,method:number,school:number){
 const days = await Promise.all(Array.from({length:7},(_,i)=>{
  const date=new Date(); date.setDate(date.getDate()+i);
  return fetchPrayerTimes(city,country,method,school,date).then(times=>({date:localDateKey(date),times}));
 }));
 return days;
}
