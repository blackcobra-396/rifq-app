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

export async function checkNotificationPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform())
    return "Notification" in window && Notification.permission === "granted";
  try { return (await LocalNotifications.checkPermissions()).display === "granted"; }
  catch { return false; }
}

/** Alarmes exactes Android 12+ : sans elles, adhan/rappels peuvent glisser. */
export async function checkExactAlarm(): Promise<boolean | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const r: any = await (LocalNotifications as any).checkExactNotificationSetting();
    return r?.exact_alarm === "granted";
  } catch { return null; }
}

/** Ouvre l'écran Android « Alarmes et rappels » pour Rifq. */
export async function requestExactAlarm(): Promise<boolean | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const r: any = await (LocalNotifications as any).changeExactNotificationSetting();
    return r?.exact_alarm === "granted";
  } catch { return null; }
}

export async function pendingNotificationCount(): Promise<number | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try { return (await LocalNotifications.getPending()).notifications.length; }
  catch { return null; }
}

/** Test réel : notification dans 1 minute, canal rappels, allowWhileIdle.
 *  L'utilisateur peut fermer l'application et verrouiller l'écran. */
export async function sendTestNotification(lang: Lang, delayMs = 60000) {
  const c = copy[lang];
  if (Capacitor.isNativePlatform()) {
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== "granted") throw new Error("NOTIFICATION_PERMISSION");
    await ensureChannels();
    await LocalNotifications.schedule({
      notifications: [{
        id: 9901, title: c.title, body: c.body, channelId: "rappels",
        schedule: { at: new Date(Date.now() + delayMs), allowWhileIdle: true },
      }],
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

async function ensureChannels() {
  if (!Capacitor.isNativePlatform()) return;
  // Adhan : importance maximale (5). Rappels : importance haute (4),
  // son + vibration, visibles même écran verrouillé.
  for (const ch of [
    { id: "adhan", name: "Adhan — الأذان", description: "Notification à l'heure exacte de chaque prière", importance: 5 },
    { id: "rappels", name: "Rappels Rifq — التذكيرات", description: "Rappels avant/après prière et rappels quotidiens", importance: 4 },
  ]) {
    try {
      await LocalNotifications.createChannel({ ...ch, visibility: 1, vibration: true } as any);
    } catch { /* canal déjà créé : on continue */ }
  }
}

export async function schedulePrayerReminders(
  lang: Lang,
  days: { date: string; times: PrayerTimes }[],
  reminders: RifqData["reminders"],
  adhan?: Record<PrayerName, boolean>,
) {
  if (!Capacitor.isNativePlatform()) return;
  await ensureChannels();
  const ids = [
    ...Array.from({ length: 300 }, (_, i) => ({ id: 2000 + i })),
    ...Array.from({ length: 300 }, (_, i) => ({ id: 3000 + i })),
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
          notifications.push({ id: id++, title: c.title, body: `${name}: ${c.before}`, channelId: "rappels", schedule: { at, allowWhileIdle: true } });
      }
      if (reminders.afterPrayer) {
        const at = atTime(day.date, time, 5);
        if (at.getTime() > Date.now())
          notifications.push({ id: id++, title: c.title, body: `${name}: ${c.after}`, channelId: "rappels", schedule: { at, allowWhileIdle: true } });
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
    notifications.push({ id: 1001, title: c.title, body: c.body, channelId: "rappels", schedule: { on: { hour: 7, minute: 0 }, repeats: true, allowWhileIdle: true } });
  if (reminders.daytime)
    notifications.push({ id: 1003, title: c.title, body: c.body, channelId: "rappels", schedule: { on: { hour: 15, minute: 0 }, repeats: true, allowWhileIdle: true } });
  if (reminders.evening)
    notifications.push({ id: 1002, title: c.title, body: c.body, channelId: "rappels", schedule: { on: { hour: 19, minute: 0 }, repeats: true, allowWhileIdle: true } });
  if (notifications.length) await LocalNotifications.schedule({ notifications });
}

export async function scheduleDailyReminders(lang: Lang, morning: boolean, evening: boolean, daytime = false) {
  if (!Capacitor.isNativePlatform()) return;
  await ensureChannels();
  const c = copy[lang];
  await LocalNotifications.cancel({ notifications: [{ id: 1001 }, { id: 1002 }, { id: 1003 }] });
  const notifications: any[] = [];
  if (morning)
    notifications.push({ id: 1001, title: c.title, body: c.body, channelId: "rappels", schedule: { on: { hour: 7, minute: 0 }, repeats: true, allowWhileIdle: true } });
  if (evening)
    notifications.push({ id: 1002, title: c.title, body: c.body, channelId: "rappels", schedule: { on: { hour: 19, minute: 0 }, repeats: true, allowWhileIdle: true } });
  if (daytime)
    notifications.push({ id: 1003, title: c.title, body: c.body, channelId: "rappels", schedule: { on: { hour: 15, minute: 0 }, repeats: true, allowWhileIdle: true } });
  if (notifications.length) await LocalNotifications.schedule({ notifications });
}
