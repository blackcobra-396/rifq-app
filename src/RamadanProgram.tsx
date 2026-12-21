import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { BookOpen, Check, MoonStar } from "lucide-react";
import type { Lang, RamadanPlan } from "./types";
import { TOTAL_PAGES } from "./quran";
import { requestNotificationPermission } from "./notifications";

// Programme Ramadan : lire le Coran entier (604 pages du mushaf de Médine)
// en 30 jours, en douceur : ~20 pages/jour, réparties en ~4 pages après
// chacune des 5 prières. Aucune donnée nouvelle : les pages sont celles du
// mushaf déjà présent dans Rifq (chargées une à une, mises en cache).
// Rattrapage sans culpabilité : si un jour est manqué, le reste est
// simplement réparti sur les jours restants, avec un plafond doux de
// 30 pages/jour ; au-delà, la fin glisse de quelques jours, sans pression.

const PLAN_DAYS = 30;
const GENTLE_CAP = 30; // pages/jour maximum suggérées, jamais agressif
const REMINDER_ID = 4101;

const copy = {
  fr: {
    title: "🌙 Programme Ramadan — le Coran en 30 jours",
    intro:
      "604 pages en 30 jours, en douceur : environ 20 pages par jour, soit 4 pages après chaque prière. Un jour manqué ? Aucun souci, on répartit le reste tranquillement sur les jours restants.",
    startDay: "Premier jour",
    start: "Commencer le programme",
    day: (d: number) => `Jour ${d} / ${PLAN_DAYS}`,
    startsIn: (d: number) => `Le programme commence dans ${d} jour${d > 1 ? "s" : ""}. Tu peux déjà lire si tu le souhaites.`,
    pagesRead: (n: number) => `${n} / ${TOTAL_PAGES} pages lues`,
    todayGoal: (n: number) => `Objectif doux d'aujourd'hui : ${n} page${n > 1 ? "s" : ""}`,
    after: (p: string) => `Après ${p}`,
    pagesRange: (a: number, b: number) => (a === b ? `Page ${a}` : `Pages ${a}–${b}`),
    open: "Lire",
    done: "Lu",
    ahead: "Tu es en avance, alhamdulillah. Continue à ton rythme, sans pression.",
    onTrack: "Tu es dans le rythme, doucement et sûrement.",
    behind: (perDay: number) =>
      `Pas de culpabilité : le reste est réparti en douceur, environ ${perDay} pages par jour sur les jours restants.`,
    capped: (extra: number) =>
      `Pour rester doux, on plafonne à ${GENTLE_CAP} pages par jour : tu termineras environ ${extra} jour${extra > 1 ? "s" : ""} après le programme, et c'est très bien aussi.`,
    finished: "🎉 Coran terminé, qu'Allah accepte ta lecture. Tu peux recommencer quand tu veux.",
    continueAfter: (perDay: number) =>
      `Le mois est passé, mais la lecture continue en douceur : environ ${perDay} pages par jour jusqu'à la fin, sans pression.`,
    readMore: "Lire la page suivante",
    minusPage: "−1 page",
    plusPage: "+1 page lue",
    reminder: "Rappel doux chaque soir (20 h 30)",
    reminderDenied: "Autorise les notifications pour activer le rappel.",
    reset: "Recommencer le programme",
    resetConfirm: "Confirmer la remise à zéro ?",
    prayers: ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"],
  },
  en: {
    title: "🌙 Ramadan program — the Quran in 30 days",
    intro:
      "604 pages in 30 days, gently: about 20 pages a day, roughly 4 pages after each prayer. Missed a day? No worries, the rest is simply spread over the remaining days.",
    startDay: "First day",
    start: "Start the program",
    day: (d: number) => `Day ${d} / ${PLAN_DAYS}`,
    startsIn: (d: number) => `The program starts in ${d} day${d > 1 ? "s" : ""}. You can already read if you wish.`,
    pagesRead: (n: number) => `${n} / ${TOTAL_PAGES} pages read`,
    todayGoal: (n: number) => `Today's gentle goal: ${n} page${n > 1 ? "s" : ""}`,
    after: (p: string) => `After ${p}`,
    pagesRange: (a: number, b: number) => (a === b ? `Page ${a}` : `Pages ${a}–${b}`),
    open: "Read",
    done: "Read",
    ahead: "You are ahead, alhamdulillah. Keep going at your own pace, no pressure.",
    onTrack: "You are on track, gently and steadily.",
    behind: (perDay: number) =>
      `No guilt: the rest is spread gently, about ${perDay} pages a day over the remaining days.`,
    capped: (extra: number) =>
      `To stay gentle, we cap at ${GENTLE_CAP} pages a day: you will finish about ${extra} day${extra > 1 ? "s" : ""} after the program, and that is perfectly fine.`,
    finished: "🎉 Quran completed, may Allah accept your reading. You can start again whenever you wish.",
    continueAfter: (perDay: number) =>
      `The month has passed, but reading continues gently: about ${perDay} pages a day until the end, no pressure.`,
    readMore: "Read the next page",
    minusPage: "−1 page",
    plusPage: "+1 page read",
    reminder: "Gentle reminder every evening (8:30 pm)",
    reminderDenied: "Allow notifications to enable the reminder.",
    reset: "Restart the program",
    resetConfirm: "Confirm reset?",
    prayers: ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"],
  },
  ar: {
    title: "🌙 برنامج رمضان — ختم القرآن في ٣٠ يوماً",
    intro:
      "٦٠٤ صفحات في ٣٠ يوماً برفق: نحو ٢٠ صفحة في اليوم، أي ٤ صفحات بعد كل صلاة. فاتك يوم؟ لا بأس، يُوزَّع الباقي بهدوء على الأيام المتبقية.",
    startDay: "اليوم الأول",
    start: "بدء البرنامج",
    day: (d: number) => `اليوم ${d} / ${PLAN_DAYS}`,
    startsIn: (d: number) => `يبدأ البرنامج بعد ${d} ${d > 1 ? "أيام" : "يوم"}. يمكنك القراءة من الآن إن أحببت.`,
    pagesRead: (n: number) => `قُرئت ${n} / ${TOTAL_PAGES} صفحة`,
    todayGoal: (n: number) => `هدف اليوم برفق: ${n} صفحة`,
    after: (p: string) => `بعد ${p}`,
    pagesRange: (a: number, b: number) => (a === b ? `صفحة ${a}` : `صفحات ${a}–${b}`),
    open: "اقرأ",
    done: "قُرئت",
    ahead: "أنت متقدم، الحمد لله. واصل بالوتيرة التي تناسبك دون ضغط.",
    onTrack: "أنت في الإيقاع الصحيح، برفق وثبات.",
    behind: (perDay: number) =>
      `لا لوم ولا شعور بالذنب: يُوزَّع الباقي برفق، نحو ${perDay} صفحة في اليوم على الأيام المتبقية.`,
    capped: (extra: number) =>
      `حفاظاً على الرفق، الحد الأقصى ${GENTLE_CAP} صفحة في اليوم: ستختم بعد البرنامج بنحو ${extra} ${extra > 1 ? "أيام" : "يوم"}، وهذا طيب أيضاً.`,
    finished: "🎉 ختمت القرآن، تقبل الله قراءتك. يمكنك البدء من جديد متى شئت.",
    continueAfter: (perDay: number) =>
      `انقضى الشهر، لكن القراءة تتواصل برفق: نحو ${perDay} صفحة في اليوم حتى الختم، دون ضغط.`,
    readMore: "قراءة الصفحة التالية",
    minusPage: "− صفحة",
    plusPage: "+ صفحة قُرئت",
    reminder: "تذكير لطيف كل مساء (٢٠:٣٠)",
    reminderDenied: "اسمح بالإشعارات لتفعيل التذكير.",
    reset: "إعادة بدء البرنامج",
    resetConfirm: "تأكيد التصفير؟",
    prayers: ["الفجر", "الظهر", "العصر", "المغرب", "العشاء"],
  },
} as const;

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function parseKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function dayDiff(a: Date, b: Date) {
  const ms = 24 * 60 * 60 * 1000;
  return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime() -
    new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime()) / ms);
}
/** Pages cumulées prévues à la fin du jour d (1..30) : 20 ou 21 pages/jour. */
function cumulativeTarget(day: number) {
  if (day <= 0) return 0;
  if (day >= PLAN_DAYS) return TOTAL_PAGES;
  return Math.round((day * TOTAL_PAGES) / PLAN_DAYS);
}
/** Découpe un objectif du jour en 5 parts aussi égales que possible. */
function splitSessions(total: number): number[] {
  const base = Math.floor(total / 5);
  const rest = total - base * 5;
  return Array.from({ length: 5 }, (_, i) => base + (i < rest ? 1 : 0));
}

export default function RamadanProgram({
  lang,
  plan,
  onChange,
  onOpenPage,
}: {
  lang: Lang;
  plan: RamadanPlan;
  onChange: (plan: RamadanPlan) => void;
  onOpenPage: (page: number) => void;
}) {
  const c = copy[lang];
  const today = dateKey(new Date());
  const [startInput, setStartInput] = useState(today);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState("");

  const started = Boolean(plan.startDate);
  const currentDay = started ? dayDiff(parseKey(plan.startDate), new Date()) + 1 : 0;
  const remainingPages = Math.max(0, TOTAL_PAGES - plan.pagesRead);
  const remainingDays = Math.max(0, PLAN_DAYS - Math.max(currentDay, 1) + 1);
  // Objectif du jour : le plus doux entre le plan initial (20 pages le
  // jour 1, 4 après chaque prière) et la répartition du reste sur les
  // jours restants. En avance => objectif 0, aucune pression.
  const plannedToday =
    cumulativeTarget(Math.min(Math.max(currentDay, 1), PLAN_DAYS)) - plan.pagesRead;
  const rawPerDay =
    remainingPages === 0 ? 0
    : currentDay > PLAN_DAYS ? Math.min(20, remainingPages)
    : plannedToday <= 0 ? 0
    : Math.min(plannedToday, Math.ceil(remainingPages / Math.max(remainingDays, 1)));
  const perDay = Math.min(rawPerDay, GENTLE_CAP);
  const capped = rawPerDay > GENTLE_CAP && remainingDays > 0;
  const extraDays = capped
    ? Math.max(0, Math.ceil(remainingPages / GENTLE_CAP) - remainingDays)
    : 0;

  // Ancre du jour : les 5 sessions du jour sont calculées une fois le matin
  // (ou à la première ouverture) et restent stables quand on coche.
  const anchorValid = plan.anchorDate === today && started;
  const anchorStart = anchorValid ? plan.anchorStart : plan.pagesRead;
  const anchorTarget = anchorValid
    ? plan.anchorTarget
    : Math.min(perDay, remainingPages);
  const sessionsDone = anchorValid ? plan.sessionsDone : [false, false, false, false, false];
  const chunks = splitSessions(anchorTarget);

  useEffect(() => {
    if (started && !anchorValid && remainingPages > 0) {
      onChange({
        ...plan,
        anchorDate: today,
        anchorStart: plan.pagesRead,
        anchorTarget: Math.min(perDay, remainingPages),
        sessionsDone: [false, false, false, false, false],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, anchorValid, today]);

  const toggleSession = (index: number) => {
    const done = [...sessionsDone];
    done[index] = !done[index];
    let cum = 0;
    chunks.forEach((n, i) => { if (done[i]) cum += n; });
    const target = Math.min(TOTAL_PAGES, anchorStart + cum);
    // Cocher avance la progression ; décocher la recule seulement si elle
    // n'a pas été dépassée par une lecture libre entre-temps.
    const pagesRead = done[index]
      ? Math.max(plan.pagesRead, target)
      : plan.pagesRead <= anchorStart + chunks.slice(0, index + 1).reduce((a, b) => a + b, 0)
        ? target
        : plan.pagesRead;
    onChange({ ...plan, anchorDate: today, anchorStart, anchorTarget, sessionsDone: done, pagesRead });
  };

  const setReminder = async (on: boolean) => {
    onChange({ ...plan, reminder: on });
    if (!Capacitor.isNativePlatform()) return;
    try {
      if (!on) {
        await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
        return;
      }
      const granted = await requestNotificationPermission();
      if (!granted) {
        onChange({ ...plan, reminder: false });
        setNotice(c.reminderDenied);
        return;
      }
      try {
        await LocalNotifications.createChannel({
          id: "rappels", name: "Rappels Rifq — التذكيرات",
          description: "Rappels doux de Rifq", importance: 4, visibility: 1, vibration: true,
        } as any);
      } catch { /* canal déjà créé */ }
      await LocalNotifications.schedule({
        notifications: [{
          id: REMINDER_ID,
          title: c.title,
          body: lang === "ar"
            ? "وقت قراءة اليوم برفق: نحو ٤ صفحات بعد كل صلاة."
            : lang === "en"
              ? "Time for today's gentle reading: about 4 pages after each prayer."
              : "C'est le moment de la lecture du jour, en douceur : environ 4 pages après chaque prière.",
          channelId: "rappels",
          schedule: { on: { hour: 20, minute: 30 }, repeats: true, allowWhileIdle: true },
        }],
      });
    } catch { /* le rappel reste optionnel */ }
  };

  const percent = Math.round((plan.pagesRead / TOTAL_PAGES) * 100);
  const expectedByYesterday = cumulativeTarget(Math.min(Math.max(currentDay - 1, 0), PLAN_DAYS));
  const statusMessage =
    remainingPages === 0 ? c.finished
    : currentDay < 1 ? c.startsIn(1 - currentDay)
    : currentDay > PLAN_DAYS ? c.continueAfter(perDay)
    : capped ? c.capped(extraDays)
    : plan.pagesRead >= cumulativeTarget(currentDay) ? c.ahead
    : plan.pagesRead >= expectedByYesterday ? c.onTrack
    : c.behind(perDay);

  let sessionStart = anchorStart + 1;
  const sessions = chunks.map((n, i) => {
    const range = { start: sessionStart, end: Math.min(TOTAL_PAGES, sessionStart + n - 1), count: n, index: i };
    sessionStart += n;
    return range;
  }).filter((s) => s.count > 0 && s.start <= TOTAL_PAGES);

  return (
    <div className="soft-card ramadan-card">
      <div className="card-title">
        <MoonStar size={18} />
        <strong>{c.title}</strong>
      </div>
      <p>{c.intro}</p>
      {!started ? (
        <>
          <label className="field-label" htmlFor="ramadan-start">{c.startDay}</label>
          <input
            id="ramadan-start"
            className="wide-select"
            type="date"
            value={startInput}
            onChange={(e) => setStartInput(e.target.value || today)}
          />
          <button
            className="primary-button"
            onClick={() =>
              onChange({
                startDate: startInput, pagesRead: 0, reminder: plan.reminder,
                anchorDate: "", anchorStart: 0, anchorTarget: 0,
                sessionsDone: [false, false, false, false, false],
              })
            }
          >
            {c.start}
          </button>
        </>
      ) : (
        <>
          <div className="ramadan-head">
            <strong>{c.day(Math.min(Math.max(currentDay, 1), PLAN_DAYS))}</strong>
            <span>{c.pagesRead(plan.pagesRead)} · {percent} %</span>
          </div>
          <div className="ramadan-progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <div style={{ width: `${percent}%` }} />
          </div>
          <p className="ramadan-status">{statusMessage}</p>
          {remainingPages > 0 && anchorTarget > 0 && (
            <>
              <p className="ramadan-goal">{c.todayGoal(anchorTarget)}</p>
              <div className="ramadan-sessions">
                {sessions.map((s) => (
                  <div className="ramadan-session" key={s.index}>
                    <button
                      className={sessionsDone[s.index] ? "status active" : "status"}
                      onClick={() => toggleSession(s.index)}
                      aria-label={`${c.after(c.prayers[s.index])} — ${c.done}`}
                      aria-pressed={sessionsDone[s.index]}
                    >
                      <Check size={17} />
                    </button>
                    <div className="ramadan-session-name">
                      <strong>{c.after(c.prayers[s.index])}</strong>
                      <small>{c.pagesRange(s.start, s.end)}</small>
                    </div>
                    <button className="chip" onClick={() => onOpenPage(s.start)}>
                      <BookOpen size={14} /> {c.open}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
          <div className="ramadan-actions">
            {remainingPages > 0 && (
              <button className="chip" onClick={() => onOpenPage(Math.min(TOTAL_PAGES, plan.pagesRead + 1))}>
                <BookOpen size={14} /> {c.readMore}
              </button>
            )}
            <button
              className="chip"
              disabled={plan.pagesRead <= 0}
              onClick={() => onChange({ ...plan, pagesRead: Math.max(0, plan.pagesRead - 1) })}
            >
              {c.minusPage}
            </button>
            <button
              className="chip"
              disabled={remainingPages <= 0}
              onClick={() => onChange({ ...plan, pagesRead: Math.min(TOTAL_PAGES, plan.pagesRead + 1) })}
            >
              {c.plusPage}
            </button>
          </div>
          <div className="reminder-row">
            <span>{c.reminder}</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={plan.reminder}
                onChange={(e) => setReminder(e.target.checked)}
              />
              <span />
            </label>
          </div>
          {notice && <p className="notice">{notice}</p>}
          <button
            className="text-button ramadan-reset"
            onClick={() => {
              if (!confirmReset) { setConfirmReset(true); return; }
              setConfirmReset(false);
              void setReminder(false);
              onChange({
                startDate: "", pagesRead: 0, reminder: false,
                anchorDate: "", anchorStart: 0, anchorTarget: 0,
                sessionsDone: [false, false, false, false, false],
              });
            }}
          >
            {confirmReset ? c.resetConfirm : c.reset}
          </button>
        </>
      )}
    </div>
  );
}
