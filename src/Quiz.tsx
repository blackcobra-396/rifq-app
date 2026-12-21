import { useMemo, useState } from "react";
import { GraduationCap, RotateCcw, Trophy } from "lucide-react";
import type { Lang } from "./types";
import { quizQuestions, type QuizLevel, type QuizQuestion } from "./quiz-data";

// Quiz coranique : enfants et adultes, questions vérifiées avec sources,
// explication après chaque réponse, score et meilleur score gardé sur
// l'appareil. Doux : pas de minuteur agressif, pas de classement public.
const L = {
  fr: {
    title: "Quiz coranique",
    intro:
      "Apprendre en s'amusant, pour les enfants et les grands. Chaque réponse est expliquée avec sa source.",
    child: "🧒 Enfants",
    adult: "🎓 Adultes",
    questions: (n: number) => `${n} questions`,
    best: (n: number, total: number) => `Meilleur score : ${n}/${total} ⭐`,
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
    again: "Rejouer",
    changeLevel: "Changer de niveau",
  },
  en: {
    title: "Quran quiz",
    intro:
      "Learn while having fun, for children and grown-ups. Every answer is explained with its source.",
    child: "🧒 Children",
    adult: "🎓 Adults",
    questions: (n: number) => `${n} questions`,
    best: (n: number, total: number) => `Best score: ${n}/${total} ⭐`,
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
    again: "Play again",
    changeLevel: "Change level",
  },
  ar: {
    title: "مسابقة قرآنية",
    intro: "تعلّم باللعب، للصغار والكبار. كل جواب مشروح مع مصدره.",
    child: "🧒 الأطفال",
    adult: "🎓 الكبار",
    questions: (n: number) => `${n} سؤالاً`,
    best: (n: number, total: number) => `أفضل نتيجة: ${n}/${total} ⭐`,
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
    again: "العب من جديد",
    changeLevel: "تغيير المستوى",
  },
} as const;

interface RoundQuestion {
  q: QuizQuestion;
  options: string[];
  answer: number;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const bestKey = (level: QuizLevel) => `rifq-quiz-best-${level}`;
const loadBest = (level: QuizLevel) => {
  try {
    const n = Number(localStorage.getItem(bestKey(level)));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
};

export default function Quiz({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [level, setLevel] = useState<QuizLevel | null>(null);
  const [round, setRound] = useState<RoundQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [best, setBest] = useState<Record<QuizLevel, number | null>>(() => ({
    child: loadBest("child"),
    adult: loadBest("adult"),
  }));

  const counts = useMemo(
    () => ({
      child: quizQuestions.filter((q) => q.level === "child").length,
      adult: quizQuestions.filter((q) => q.level === "adult").length,
    }),
    [],
  );

  const start = (lv: QuizLevel) => {
    const qs = shuffle(quizQuestions.filter((q) => q.level === lv)).map((q) => {
      const order = shuffle(q.options[lang].map((_, i) => i));
      return {
        q,
        options: order.map((i) => q.options[lang][i]),
        answer: order.indexOf(q.answer),
      };
    });
    setLevel(lv);
    setRound(qs);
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
      setDone(true);
      if (level && (best[level] == null || score > best[level]!)) {
        try { localStorage.setItem(bestKey(level), String(score)); } catch { /* ignore */ }
        setBest((b) => ({ ...b, [level]: score }));
      }
    } else {
      setIndex(index + 1);
      setPicked(null);
    }
  };

  if (!level || round.length === 0) {
    return (
      <div className="soft-card quiz-card">
        <div className="card-title">
          <GraduationCap size={18} />
          <strong>{t.title}</strong>
        </div>
        <p className="muted">{t.intro}</p>
        {(["child", "adult"] as QuizLevel[]).map((lv) => (
          <button key={lv} className="primary-button quiz-level" onClick={() => start(lv)}>
            <span>{lv === "child" ? t.child : t.adult}</span>
            <small>
              {t.questions(counts[lv])}
              {best[lv] != null ? ` · ${t.best(best[lv]!, counts[lv])}` : ""}
            </small>
          </button>
        ))}
      </div>
    );
  }

  if (done) {
    const ratio = round.length ? score / round.length : 0;
    const message = t.messages[ratio >= 0.85 ? 2 : ratio >= 0.5 ? 1 : 0];
    return (
      <div className="soft-card quiz-card quiz-result">
        <Trophy size={34} className="gold-icon" />
        <div className="quiz-final-score">{t.result(score, round.length)}</div>
        <p>{message}</p>
        <p className="muted">{t.best(best[level] ?? score, round.length)}</p>
        <button className="primary-button" onClick={() => start(level)}>
          <RotateCcw size={16} /> {t.again}
        </button>
        <button
          className="primary-button secondary-button"
          onClick={() => { setLevel(null); setRound([]); setDone(false); }}
        >
          {t.changeLevel}
        </button>
      </div>
    );
  }

  const current = round[index];
  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{level === "child" ? t.child : t.adult}</span>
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
