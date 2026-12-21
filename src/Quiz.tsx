import { useMemo, useState } from "react";
import { GraduationCap, Lock, RotateCcw, Trophy } from "lucide-react";
import type { Lang } from "./types";
import {
  quizQuestions,
  type QuizLevel,
  type QuizQuestion,
  type QuizTheme,
} from "./quiz-data";
import {
  DIFFICULTY_UNLOCK,
  difficultyUnlocked,
  loadProgress,
  markQuizSeen,
  recordGame,
  shuffle,
} from "./games-progress";

// Grande banque de quiz Rifq : enfants et adultes, 6 thèmes,
// 3 difficultés débloquées en douceur avec les étoiles, parties de
// 10 questions tirées sans répéter celles déjà vues tant qu'il en
// reste. Explication et source après chaque réponse, pas de minuteur.
const THEMES: ("all" | QuizTheme)[] = [
  "all", "coran", "prophetes", "sira", "priere", "ramadan", "hadiths",
];

const L = {
  fr: {
    title: "Quiz coranique",
    intro: (n: number) =>
      `${n} questions pour apprendre le dîn en jouant, enfants et grands. Chaque réponse est expliquée avec sa source. Les questions déjà vues ne reviennent pas tant qu'il en reste des nouvelles.`,
    stars: (n: number) => `Tes étoiles : ${n} ⭐`,
    child: "🧒 Enfants",
    adult: "🎓 Adultes",
    themes: {
      all: "🌙 Tous les thèmes", coran: "📖 Coran", prophetes: "🕊️ Prophètes",
      sira: "💛 Sira du Prophète ﷺ", priere: "🕌 Prière", ramadan: "🌙 Ramadan",
      hadiths: "📜 Hadiths",
    } as Record<string, string>,
    difficulty: "Difficulté",
    diffNames: { 1: "🌱 Doux", 2: "🌿 Moyen", 3: "🌳 Fort" } as Record<number, string>,
    locked: (n: number) => `🔒 dès ${n} ⭐`,
    questions: (n: number) => `${n} questions dans la banque`,
    roundInfo: "Partie de 10 questions",
    start: "Commencer",
    progress: (i: number, n: number) => `Question ${i} / ${n}`,
    score: (n: number) => `Score : ${n} ⭐`,
    correct: "✓ Bonne réponse, barakallahu fik !",
    wrong: "Pas tout à fait, voici l'explication :",
    source: "Source",
    next: "Question suivante",
    finish: "Voir mon résultat",
    result: (n: number, total: number) => `${n} / ${total}`,
    messages: [
      "Continue doucement, chaque question apprise est un pas. 🌱",
      "Bien ! Encore un peu et tu seras incollable. 🌿",
      "Excellent, qu'Allah te récompense ! 🌟",
    ],
    again: "Rejouer 10 nouvelles questions",
    changeLevel: "Changer de thème / niveau",
    seenInfo: (seen: number, total: number) => `Questions déjà découvertes : ${seen} / ${total}`,
  },
  en: {
    title: "Quran quiz",
    intro: (n: number) =>
      `${n} questions to learn the deen while playing, children and grown-ups. Every answer is explained with its source. Questions you have seen do not come back while new ones remain.`,
    stars: (n: number) => `Your stars: ${n} ⭐`,
    child: "🧒 Children",
    adult: "🎓 Adults",
    themes: {
      all: "🌙 All themes", coran: "📖 Quran", prophetes: "🕊️ Prophets",
      sira: "💛 Seerah of the Prophet ﷺ", priere: "🕌 Prayer", ramadan: "🌙 Ramadan",
      hadiths: "📜 Hadiths",
    } as Record<string, string>,
    difficulty: "Difficulty",
    diffNames: { 1: "🌱 Gentle", 2: "🌿 Medium", 3: "🌳 Strong" } as Record<number, string>,
    locked: (n: number) => `🔒 at ${n} ⭐`,
    questions: (n: number) => `${n} questions in the bank`,
    roundInfo: "Round of 10 questions",
    start: "Start",
    progress: (i: number, n: number) => `Question ${i} / ${n}`,
    score: (n: number) => `Score: ${n} ⭐`,
    correct: "✓ Correct, barakallahu fik!",
    wrong: "Not quite — here is the explanation:",
    source: "Source",
    next: "Next question",
    finish: "See my result",
    result: (n: number, total: number) => `${n} / ${total}`,
    messages: [
      "Keep going gently; every question learned is a step. 🌱",
      "Well done! A little more and you'll be unbeatable. 🌿",
      "Excellent, may Allah reward you! 🌟",
    ],
    again: "Play 10 new questions",
    changeLevel: "Change theme / level",
    seenInfo: (seen: number, total: number) => `Questions discovered so far: ${seen} / ${total}`,
  },
  ar: {
    title: "مسابقة قرآنية",
    intro: (n: number) =>
      `${n} سؤالاً لتعلّم الدين باللعب، للصغار والكبار. كل جواب مشروح مع مصدره. الأسئلة التي رأيتها لا تعود ما دامت هناك أسئلة جديدة.`,
    stars: (n: number) => `نجومك: ${n} ⭐`,
    child: "🧒 الأطفال",
    adult: "🎓 الكبار",
    themes: {
      all: "🌙 كل المواضيع", coran: "📖 القرآن", prophetes: "🕊️ الأنبياء",
      sira: "💛 سيرة النبي ﷺ", priere: "🕌 الصلاة", ramadan: "🌙 رمضان",
      hadiths: "📜 الأحاديث",
    } as Record<string, string>,
    difficulty: "المستوى",
    diffNames: { 1: "🌱 سهل", 2: "🌿 متوسط", 3: "🌳 قوي" } as Record<number, string>,
    locked: (n: number) => `🔒 عند ${n} ⭐`,
    questions: (n: number) => `${n} سؤالاً في البنك`,
    roundInfo: "جولة من ١٠ أسئلة",
    start: "ابدأ",
    progress: (i: number, n: number) => `السؤال ${i} / ${n}`,
    score: (n: number) => `النتيجة: ${n} ⭐`,
    correct: "✓ جواب صحيح، بارك الله فيك!",
    wrong: "ليس تماماً، إليك الشرح:",
    source: "المصدر",
    next: "السؤال التالي",
    finish: "عرض نتيجتي",
    result: (n: number, total: number) => `${n} / ${total}`,
    messages: [
      "واصل برفق، كل سؤال تتعلمه خطوة. 🌱",
      "أحسنت! قليلاً بعد وتصبح لا تُهزم. 🌿",
      "ممتاز، جزاك الله خيراً! 🌟",
    ],
    again: "العب ١٠ أسئلة جديدة",
    changeLevel: "تغيير الموضوع / المستوى",
    seenInfo: (seen: number, total: number) => `الأسئلة المكتشفة: ${seen} / ${total}`,
  },
} as const;

interface RoundQuestion {
  q: QuizQuestion;
  options: string[];
  answer: number;
}

export default function Quiz({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [level, setLevel] = useState<QuizLevel>("child");
  const [theme, setTheme] = useState<"all" | QuizTheme>("all");
  const [difficulty, setDifficulty] = useState<1 | 2 | 3>(1);
  const [stars, setStars] = useState(() => loadProgress().stars);
  const [seenCount, setSeenCount] = useState(() => loadProgress().seenQuiz.length);
  const [round, setRound] = useState<RoundQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const pool = useMemo(
    () =>
      quizQuestions.filter(
        (q) =>
          q.level === level &&
          (theme === "all" || q.theme === theme) &&
          q.difficulty <= difficulty,
      ),
    [level, theme, difficulty],
  );

  const start = () => {
    const seen = new Set(loadProgress().seenQuiz);
    const fresh = shuffle(pool.filter((q) => !seen.has(q.id)));
    const old = shuffle(pool.filter((q) => seen.has(q.id)));
    const chosen = [...fresh, ...old].slice(0, 10);
    setRound(
      chosen.map((q) => {
        const order = shuffle(q.options[lang].map((_, i) => i));
        return {
          q,
          options: order.map((i) => q.options[lang][i]),
          answer: order.indexOf(q.answer),
        };
      }),
    );
    setIndex(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  };

  const pick = (i: number) => {
    if (picked != null) return;
    setPicked(i);
    if (i === round[index].answer) setScore((s) => s + 1);
  };

  const next = () => {
    if (index + 1 >= round.length) {
      markQuizSeen(round.map((r) => r.q.id));
      const p = recordGame(`quiz-${level}-${theme}`, score, score);
      setStars(p.stars);
      setSeenCount(p.seenQuiz.length);
      setDone(true);
    } else {
      setIndex(index + 1);
      setPicked(null);
    }
  };

  if (done) {
    const ratio = round.length ? score / round.length : 0;
    const message = t.messages[ratio >= 0.85 ? 2 : ratio >= 0.5 ? 1 : 0];
    return (
      <div className="soft-card quiz-card quiz-result">
        <Trophy size={34} className="gold-icon" />
        <div className="quiz-final-score">{t.result(score, round.length)}</div>
        <p>{message}</p>
        <p className="muted">{t.stars(stars)} · {t.seenInfo(seenCount, quizQuestions.length)}</p>
        <button className="primary-button" onClick={start}>
          <RotateCcw size={16} /> {t.again}
        </button>
        <button
          className="primary-button secondary-button"
          onClick={() => { setRound([]); setDone(false); }}
        >
          {t.changeLevel}
        </button>
      </div>
    );
  }

  if (round.length === 0) {
    return (
      <div className="soft-card quiz-card">
        <div className="card-title">
          <GraduationCap size={18} />
          <strong>{t.title}</strong>
          <span className="tag">{t.stars(stars)}</span>
        </div>
        <p className="muted">{t.intro(quizQuestions.length)}</p>
        <div className="game-chip-row" role="group" aria-label={t.child}>
          {(["child", "adult"] as QuizLevel[]).map((lv) => (
            <button
              key={lv}
              className={`game-chip${level === lv ? " game-chip-on" : ""}`}
              onClick={() => setLevel(lv)}
            >
              {lv === "child" ? t.child : t.adult}
            </button>
          ))}
        </div>
        <div className="game-chip-row">
          {THEMES.map((th) => (
            <button
              key={th}
              className={`game-chip${theme === th ? " game-chip-on" : ""}`}
              onClick={() => setTheme(th)}
            >
              {t.themes[th]}
            </button>
          ))}
        </div>
        <p className="muted" style={{ marginBottom: 4 }}>{t.difficulty}</p>
        <div className="game-chip-row">
          {([1, 2, 3] as const).map((d) => {
            const unlocked = difficultyUnlocked(d, stars);
            return (
              <button
                key={d}
                className={`game-chip${difficulty === d ? " game-chip-on" : ""}`}
                disabled={!unlocked}
                onClick={() => setDifficulty(d)}
              >
                {unlocked ? t.diffNames[d] : <><Lock size={12} /> {t.diffNames[d]} {t.locked(DIFFICULTY_UNLOCK[d])}</>}
              </button>
            );
          })}
        </div>
        <button className="primary-button quiz-level" onClick={start} disabled={pool.length === 0}>
          <span>{t.start}</span>
          <small>{t.roundInfo} · {t.questions(pool.length)}</small>
        </button>
        <p className="muted">{t.seenInfo(seenCount, quizQuestions.length)}</p>
      </div>
    );
  }

  const current = round[index];
  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{level === "child" ? t.child : t.adult} · {t.themes[current.q.theme]}</span>
        <span>{t.progress(index + 1, round.length)}</span>
        <span>{t.score(score)}</span>
      </div>
      <div className="ramadan-progress" aria-hidden="true">
        <div style={{ width: `${((index + (picked != null ? 1 : 0)) / round.length) * 100}%` }} />
      </div>
      <p className="quiz-question">{current.q.q[lang]}</p>
      <div className="quiz-options">
        {current.options.map((opt, i) => {
          const state =
            picked == null ? "" : i === current.answer ? " quiz-right" : i === picked ? " quiz-wrong" : " quiz-dim";
          return (
            <button key={i} className={`quiz-option${state}`} onClick={() => pick(i)} disabled={picked != null}>
              {opt}
              {picked != null && i === current.answer ? " ✓" : picked === i ? " ✗" : ""}
            </button>
          );
        })}
      </div>
      {picked != null && (
        <div className="quiz-explain" aria-live="polite">
          <strong>{picked === current.answer ? t.correct : t.wrong}</strong>
          <p>{current.q.explain[lang]}</p>
          <small>{t.source} : {current.q.source}</small>
          <button className="primary-button" onClick={next}>
            {index + 1 >= round.length ? t.finish : t.next}
          </button>
        </div>
      )}
    </div>
  );
}
