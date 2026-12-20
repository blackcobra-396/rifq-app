import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type { Lang, PrayerName, PrayerTimes, RifqData } from "./types";

// Notifications locales Android (Capacitor).
// - Rappels doux (avant/après prière, matin, soir, journée) : ids 1001-1003 et 2000+.
// - Adhan : une notification à l'heure EXACTE de chaque prière activée,
//   sur un canal Android dédié « adhan » en importance maximale, ids 3000+.
//   En arrière-plan, Android joue le son de notification du canal ; l'adhan
//   complet prononcé en arabe (synthèse vocale) joue quand l'application
//   est ouverte (voir adhan.ts et le minuteur dans App.tsx). La lecture
//   complète en arrière-plan exigerait un service natif Android dédié.
// Limites Android : autorisation de notifications requise (Android 13+),
// alarmes exactes et optimisation de batterie peuvent retarder ou bloquer
// les notifications selon le fabricant ; l'utilisateur doit autoriser
// l'application dans les réglages du téléphone.
const copy = {
  fr: {
    title: "Un petit rappel de Rifq",
    body: "Prends un instant pour ton dhikr. Avance à ton rythme.",
    before: "La prière approche. Prépare-toi tranquillement.",
    after: "Un petit moment de dhikr après la prière, si tu le souhaites.",
    adhanTitle: "الأذان — C'est l'heure de la prière",
    adhanBody: (name: string, time: string) => `${name} · ${time} — حي على الصلاة، حي على الفلاح`,
  },
  en: {
    title: "A gentle reminder from Rifq",
    body: "Take a moment for your dhikr. Move at your own pace.",
    before: "Prayer time is approaching. Take a calm moment to prepare.",
    after: "A moment of dhikr after prayer, if you wish.",
    adhanTitle: "الأذان — It is time for prayer",
    adhanBody: (name: string, time: string) => `${name} · ${time} — حي على الصلاة، حي على الفلاح`,
  },
  ar: {
    title: "تذكير لطيف من رِفق",
    body: "خذ لحظة للذكر. تقدّم بالوتيرة التي تناسبك.",
    before: "اقترب وقت الصلاة. استعد بهدوء.",
    after: "لحظة ذكر بعد الصلاة إن أحببت.",
    adhanTitle: "الأذان — حان وقت الصلاة",
    adhanBody: (name: string, time: string) => `${name} · ${time} — حي على الصلاة، حي على الفلاح`,
  },
};

export async function requestNotificationPermission() {
  if (!Capacitor.isNativePlatform()) {
    if ("Notification" in window) return (await Notification.requestPermission()) === "granted";
    return false;
  }
  const current = await LocalNotifications.checkPermissions();
  if (current.display === "granted") return true;
  const result = await LocalNotifications.requestPermissions();
  return result.display === "granted";
}

export async function sendTestNotification(lang: Lang) {
  const c = copy[lang];
  if (Capacitor.isNativePlatform()) {
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== "granted") throw new Error("NOTIFICATION_PERMISSION");
    await LocalNotifications.schedule({
      notifications: [{ id: 9901, title: c.title, body: c.body, schedule: { at: new Date(Date.now() + 3000) } }],
    });
  } else if ("Notification" in window && Notification.permission === "granted") {
    new Notification(c.title, { body: c.body });
  } else throw new Error("NOTIFICATION_PERMISSION");
}

function atTime(dateKey: string, time: string, offsetMinutes = 0) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  return new Date(y, m - 1, d, h, min + offsetMinutes, 0, 0);
}

async function ensureAdhanChannel() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: "adhan",
      name: "Adhan — الأذان",
      description: "Notification à l'heure exacte de chaque prière",
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  } catch {
    // Canal déjà créé ou plateforme sans canaux : on continue.
  }
}

export async function schedulePrayerReminders(
  lang: Lang,
  days: { date: string; times: PrayerTimes }[],
  reminders: RifqData["reminders"],
  adhan?: Record<PrayerName, boolean>,
) {
  if (!Capacitor.isNativePlatform()) return;
  await ensureAdhanChannel();
  const ids = [
    ...Array.from({ length: 100 }, (_, i) => ({ id: 2000 + i })),
    ...Array.from({ length: 100 }, (_, i) => ({ id: 3000 + i })),
    { id: 1001 },
    { id: 1002 },
    { id: 1003 },
  ];
  await LocalNotifications.cancel({ notifications: ids });
  const c = copy[lang];
  const notifications: any[] = [];
  let id = 2000;
  let adhanId = 3000;
  for (const day of days) {
    for (const [name, time] of Object.entries(day.times)) {
      if (reminders.beforePrayer) {
        const at = atTime(day.date, time, -10);
        if (at.getTime() > Date.now())
          notifications.push({ id: id++, title: c.title, body: `${name}: ${c.before}`, schedule: { at } });
      }
      if (reminders.afterPrayer) {
        const at = atTime(day.date, time, 5);
        if (at.getTime() > Date.now())
          notifications.push({ id: id++, title: c.title, body: `${name}: ${c.after}`, schedule: { at } });
      }
      if (adhan?.[name as PrayerName]) {
        const at = atTime(day.date, time, 0);
        if (at.getTime() > Date.now())
          notifications.push({
            id: adhanId++,
            title: c.adhanTitle,
            body: c.adhanBody(name, time),
            channelId: "adhan",
            schedule: { at, allowWhileIdle: true },
            extra: { kind: "adhan", prayer: name },
          });
      }
    }
  }
  if (reminders.morning)
    notifications.push({ id: 1001, title: c.title, body: c.body, schedule: { on: { hour: 7, minute: 0 }, repeats: true } });
  if (reminders.daytime)
    notifications.push({ id: 1003, title: c.title, body: c.body, schedule: { on: { hour: 15, minute: 0 }, repeats: true } });
  if (reminders.evening)
    notifications.push({ id: 1002, title: c.title, body: c.body, schedule: { on: { hour: 19, minute: 0 }, repeats: true } });
  if (notifications.length) await LocalNotifications.schedule({ notifications });
}

export async function scheduleDailyReminders(lang: Lang, morning: boolean, evening: boolean, daytime = false) {
  if (!Capacitor.isNativePlatform()) return;
  const c = copy[lang];
  await LocalNotifications.cancel({ notifications: [{ id: 1001 }, { id: 1002 }, { id: 1003 }] });
  const notifications: any[] = [];
  if (morning)
    notifications.push({ id: 1001, title: c.title, body: c.body, schedule: { on: { hour: 7, minute: 0 }, repeats: true } });
  if (evening)
    notifications.push({ id: 1002, title: c.title, body: c.body, schedule: { on: { hour: 19, minute: 0 }, repeats: true } });
  if (daytime)
    notifications.push({ id: 1003, title: c.title, body: c.body, schedule: { on: { hour: 15, minute: 0 }, repeats: true } });
  if (notifications.length) await LocalNotifications.schedule({ notifications });
}
