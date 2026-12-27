import { useMemo, useRef, useState } from "react";
import { Gamepad2, Lightbulb, RotateCcw, Trophy } from "lucide-react";
import type { Lang } from "./types";
import { prophetRiddles, allahNames } from "./games-data";
import {
  verseItems, trueFalseItems, matchPairs, siraEvents, siraPlaces,
  surahInfos, wordItems,
} from "./games2-data";
import { quizQuestions } from "./quiz-data";
import { loadProgress, recordGame, shuffle } from "./games-progress";

// Grande bibliothèque de jeux Rifq : apprendre le dîn en jouant
// longtemps, enfants et grands, FR/EN/AR, explication et source
// après chaque réponse, étoiles et meilleurs scores sur l'appareil,
// aucun minuteur agressif, aucun classement.
const L = {
  fr: {
    title: "Jeux pour apprendre",
    intro: "Beaucoup de jeux propres et doux, pour les enfants et les grands. On apprend le dîn en jouant, sans minuteur ni pression, et on ne finit pas en deux-deux.",
    stars: (n: number) => `Tes étoiles : ${n} ⭐`,
    best: (n: number) => `Meilleur : ${n} ⭐`,
    back: "Autres jeux",
    again: "Rejouer",
    source: "Source",
    correct: "✓ Bravo, barakallahu fik !",
    wrong: "Pas tout à fait, voici l'explication :",
    next: "Suivant",
    finish: "Voir mon résultat",
    result: (n: number, total: number) => `${n} / ${total} ⭐`,
    progress: (i: number, n: number) => `${i} / ${n}`,
    score: (n: number) => `${n} ⭐`,
    games: {
      daily: ["📅 Quiz du jour", "Une question chaque jour, en douceur, pour apprendre un pas après l'autre."],
      who: ["🤔 Qui suis-je ?", "Devine le prophète ou le compagnon avec des indices, du plus difficile au plus facile."],
      memory: ["🃏 Memory des noms d'Allah", "Associe chaque nom d'Allah à son sens, 36 noms à découvrir."],
      verse: ["📖 Complète le verset", "Retrouve le mot manquant dans des versets connus."],
      truefalse: ["⚖️ Vrai ou faux ?", "Des affirmations sur le dîn : vrai ou faux ? L'explication suit toujours."],
      match: ["🧩 Associe le prophète", "Relie chaque prophète à son miracle ou à son épreuve."],
      surahOrder: ["🔢 Ordre des sourates", "Remets les sourates dans l'ordre du mushaf."],
      siraOrder: ["🕰️ Ordre de la sira", "Remets les événements de la vie du Prophète ﷺ dans l'ordre."],
      places: ["🗺️ Carte des lieux de la sira", "Touche le bon lieu sur la carte : La Mecque, Médine, Badr, Hira…"],
      ramadan: ["🌙 Défi Ramadan en famille", "30 jours, 3 questions chaque soir à faire en famille."],
      words: ["🔤 Mots mêlés", "Retrouve les mots cachés dans la grille, lettre par lettre."],
    } as Record<string, [string, string]>,
    prophets: "🕊️ Prophètes",
    companions: "💛 Compagnons",
    all: "🌙 Tous",
    clue: (i: number) => `Indice ${i}`,
    nextClue: "Indice suivant 💡",
    whoNext: "Personnage suivant",
    pairs: (n: number, total: number) => `Paires : ${n} / ${total}`,
    tries: (n: number) => `Essais : ${n}`,
    memoryWin: "🌟 MashaAllah, toutes les paires trouvées !",
    memoryIntro: "Touche deux cartes : un nom d'Allah et son sens. Prends ton temps.",
    pairsChoice: (n: number) => `${n} paires`,
    dailyDone: "Question du jour terminée, reviens demain pour une nouvelle. 🌙",
    dailyStreak: (n: number) => `Jours de quiz accomplis : ${n} 🌿`,
    true: "✓ Vrai",
    false: "✗ Faux",
    matchIntro: "Touche un prophète, puis son miracle ou son épreuve.",
    orderIntroSurah: "Touche les sourates dans l'ordre du mushaf, de la première à la dernière.",
    orderIntroSira: "Touche les événements dans l'ordre chronologique, du premier au dernier.",
    orderWrong: "Pas celui-là pour le moment, réfléchis doucement. 🌱",
    placesIntro: "Lis la description, puis touche le bon lieu sur la carte.",
    ramadanIntro: "Choisis un jour : 3 questions à faire en famille le soir, après l'iftar. Questions Ramadan d'abord, puis découverte des autres thèmes, sans répétition sur les 30 jours.",
    ramadanDay: (n: number) => `Jour ${n}`,
    wordsIntro: "Touche les lettres dans l'ordre pour former le mot caché.",
    wordsClue: "Indice",
    wordsFound: (n: number, total: number) => `Mots trouvés : ${n} / ${total}`,
  },
  en: {
    title: "Games to learn",
    intro: "Many clean, gentle games for children and grown-ups. Learn the deen while playing, with no timer and no pressure — you will not finish in two minutes.",
    stars: (n: number) => `Your stars: ${n} ⭐`,
    best: (n: number) => `Best: ${n} ⭐`,
    back: "Other games",
    again: "Play again",
    source: "Source",
    correct: "✓ Well done, barakallahu fik!",
    wrong: "Not quite — here is the explanation:",
    next: "Next",
    finish: "See my result",
    result: (n: number, total: number) => `${n} / ${total} ⭐`,
    progress: (i: number, n: number) => `${i} / ${n}`,
    score: (n: number) => `${n} ⭐`,
    games: {
      daily: ["📅 Daily quiz", "One question every day, gently, learning step by step."],
      who: ["🤔 Who am I?", "Guess the prophet or companion with clues, from hardest to easiest."],
      memory: ["🃏 Memory of Allah's names", "Match each name of Allah with its meaning, 36 names to discover."],
      verse: ["📖 Complete the verse", "Find the missing word in well-known verses."],
      truefalse: ["⚖️ True or false?", "Statements about the deen: true or false? The explanation always follows."],
      match: ["🧩 Match the prophet", "Link each prophet to his miracle or his trial."],
      surahOrder: ["🔢 Order of the surahs", "Put the surahs back in mushaf order."],
      siraOrder: ["🕰️ Order of the Seerah", "Put the events of the Prophet's ﷺ life in order."],
      places: ["🗺️ Map of Seerah places", "Tap the right place on the map: Makkah, Madinah, Badr, Hira…"],
      ramadan: ["🌙 Ramadan family challenge", "30 days, 3 questions every evening with the family."],
      words: ["🔤 Word search", "Find the hidden words in the grid, letter by letter."],
    } as Record<string, [string, string]>,
    prophets: "🕊️ Prophets",
    companions: "💛 Companions",
    all: "🌙 All",
    clue: (i: number) => `Clue ${i}`,
    nextClue: "Next clue 💡",
    whoNext: "Next character",
    pairs: (n: number, total: number) => `Pairs: ${n} / ${total}`,
    tries: (n: number) => `Tries: ${n}`,
    memoryWin: "🌟 MashaAllah, all pairs found!",
    memoryIntro: "Tap two cards: a name of Allah and its meaning. Take your time.",
    pairsChoice: (n: number) => `${n} pairs`,
    dailyDone: "Today's question is done; come back tomorrow for a new one. 🌙",
    dailyStreak: (n: number) => `Daily quizzes completed: ${n} 🌿`,
    true: "✓ True",
    false: "✗ False",
    matchIntro: "Tap a prophet, then his miracle or his trial.",
    orderIntroSurah: "Tap the surahs in mushaf order, from first to last.",
    orderIntroSira: "Tap the events in chronological order, from first to last.",
    orderWrong: "Not that one yet; think gently. 🌱",
    placesIntro: "Read the description, then tap the right place on the map.",
    ramadanIntro: "Choose a day: 3 questions to do with the family in the evening, after iftar. Ramadan questions first, then other themes, with no repeats over the 30 days.",
    ramadanDay: (n: number) => `Day ${n}`,
    wordsIntro: "Tap the letters in order to form the hidden word.",
    wordsClue: "Clue",
    wordsFound: (n: number, total: number) => `Words found: ${n} / ${total}`,
  },
  ar: {
    title: "ألعاب للتعلّم",
    intro: "ألعاب كثيرة نظيفة ولطيفة للصغار والكبار. تعلّم الدين باللعب، بلا مؤقّت ولا ضغط، ولن تنتهي في دقيقتين.",
    stars: (n: number) => `نجومك: ${n} ⭐`,
    best: (n: number) => `الأفضل: ${n} ⭐`,
    back: "ألعاب أخرى",
    again: "العب من جديد",
    source: "المصدر",
    correct: "✓ أحسنت، بارك الله فيك!",
    wrong: "ليس تماماً، إليك الشرح:",
    next: "التالي",
    finish: "عرض نتيجتي",
    result: (n: number, total: number) => `${n} / ${total} ⭐`,
    progress: (i: number, n: number) => `${i} / ${n}`,
    score: (n: number) => `${n} ⭐`,
    games: {
      daily: ["📅 سؤال اليوم", "سؤال كل يوم برفق، لتتعلم خطوة بعد خطوة."],
      who: ["🤔 من أنا؟", "خمّن النبي أو الصحابي بالدلائل، من الأصعب إلى الأسهل."],
      memory: ["🃏 ذاكرة أسماء الله", "طابق كل اسم من أسماء الله مع معناه، 36 اسماً للاكتشاف."],
      verse: ["📖 أكمل الآية", "جد الكلمة الناقصة في آيات معروفة."],
      truefalse: ["⚖️ صح أم خطأ؟", "عبارات عن الدين: صح أم خطأ؟ والشرح يتبع دائماً."],
      match: ["🧩 طابق النبي", "اربط كل نبي بمعجزته أو ابتلائه."],
      surahOrder: ["🔢 ترتيب السور", "أعد السور إلى ترتيبها في المصحف."],
      siraOrder: ["🕰️ ترتيب السيرة", "رتّب أحداث حياة النبي ﷺ بالترتيب."],
      places: ["🗺️ خريطة أماكن السيرة", "المس المكان الصحيح على الخريطة: مكة، المدينة، بدر، حراء…"],
      ramadan: ["🌙 تحدي رمضان العائلي", "30 يوماً، 3 أسئلة كل مساء مع العائلة."],
      words: ["🔤 الكلمات المخفية", "جد الكلمات المخفية في الشبكة حرفاً حرفاً."],
    } as Record<string, [string, string]>,
    prophets: "🕊️ الأنبياء",
    companions: "💛 الصحابة",
    all: "🌙 الكل",
    clue: (i: number) => `الدليل ${i}`,
    nextClue: "الدليل التالي 💡",
    whoNext: "الشخصية التالية",
    pairs: (n: number, total: number) => `الأزواج: ${n} / ${total}`,
    tries: (n: number) => `المحاولات: ${n}`,
    memoryWin: "🌟 ما شاء الله، وجدت كل الأزواج!",
    memoryIntro: "المس بطاقتين: اسم من أسماء الله ومعناه. خذ وقتك.",
    pairsChoice: (n: number) => `${n} أزواج`,
    dailyDone: "انتهى سؤال اليوم، عد غداً لسؤال جديد. 🌙",
    dailyStreak: (n: number) => `أيام الأسئلة المنجزة: ${n} 🌿`,
    true: "✓ صح",
    false: "✗ خطأ",
    matchIntro: "المس نبياً، ثم معجزته أو ابتلاءه.",
    orderIntroSurah: "المس السور بترتيب المصحف، من الأولى إلى الأخيرة.",
    orderIntroSira: "المس الأحداث بالترتيب الزمني، من الأول إلى الأخير.",
    orderWrong: "ليس هذا الآن، فكّر برفق. 🌱",
    placesIntro: "اقرأ الوصف، ثم المس المكان الصحيح على الخريطة.",
    ramadanIntro: "اختر يوماً: 3 أسئلة مع العائلة في المساء بعد الإفطار. أسئلة رمضان أولاً ثم مواضيع أخرى، دون تكرار خلال 30 يوماً.",
    ramadanDay: (n: number) => `اليوم ${n}`,
    wordsIntro: "المس الحروف بالترتيب لتكوين الكلمة المخفية.",
    wordsClue: "الدليل",
    wordsFound: (n: number, total: number) => `الكلمات الموجودة: ${n} / ${total}`,
  },
} as const;

type GameId = "menu" | "daily" | "who" | "memory" | "verse" | "truefalse"
  | "match" | "surahOrder" | "siraOrder" | "places" | "ramadan" | "words";

function Result({ lang, score, total, onAgain, onBack }: {
  lang: Lang; score: number; total: number; onAgain: () => void; onBack: () => void;
}) {
  const t = L[lang];
  return (
    <div className="soft-card quiz-card quiz-result">
      <Trophy size={34} className="gold-icon" />
      <div className="quiz-final-score">{t.result(score, total)}</div>
      <p>{lang === "ar" ? "واصل برفق، كل لعبة خطوة في تعلّم الدين. 🌱" : lang === "en" ? "Keep going gently; every game is a step in learning the deen. 🌱" : "Continue doucement, chaque jeu est un pas pour apprendre le dîn. 🌱"}</p>
      <button className="primary-button" onClick={onAgain}><RotateCcw size={16} /> {t.again}</button>
      <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
    </div>
  );
}

// ---------- Moteur questions à choix (verset, vrai/faux, Ramadan) ----------
interface McqItem {
  q: string; options: string[]; answer: number; explain: string; source: string;
}
function shuffleMcq(items: McqItem[]): McqItem[] {
  return shuffle(items).map((it) => {
    const order = shuffle(it.options.map((_, i) => i));
    return { ...it, options: order.map((i) => it.options[i]), answer: order.indexOf(it.answer) };
  });
}
function McqRound({ lang, title, items, gameId, onBack, onFinish }: {
  lang: Lang; title: string; items: McqItem[]; gameId: string;
  onBack: () => void; onFinish?: (score: number) => void;
}) {
  const t = L[lang];
  // Options mélangées dès la première partie (pas seulement au rejeu),
  // sinon la bonne réponse est trop souvent à sa place d'origine.
  const [round, setRound] = useState<McqItem[]>(() => shuffleMcq(items));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const recorded = useRef(false);
  const current = round[index];

  const restart = () => {
    setRound(shuffleMcq(items));
    setIndex(0); setPicked(null); setScore(0); setDone(false); recorded.current = false;
  };
  const pick = (i: number) => {
    if (picked != null) return;
    setPicked(i);
    if (i === current.answer) setScore((s) => s + 1);
  };
  const next = () => {
    if (index + 1 >= round.length) {
      if (!recorded.current) {
        recorded.current = true;
        recordGame(gameId, score, score);
        onFinish?.(score);
      }
      setDone(true);
    } else { setIndex(index + 1); setPicked(null); }
  };
  if (done) return <Result lang={lang} score={score} total={round.length} onAgain={restart} onBack={onBack} />;
  if (!current) return null;
  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{title}</span>
        <span>{t.progress(index + 1, round.length)}</span>
        <span>{t.score(score)}</span>
      </div>
      <div className="ramadan-progress" aria-hidden="true">
        <div style={{ width: `${((index + (picked != null ? 1 : 0)) / round.length) * 100}%` }} />
      </div>
      <p className="quiz-question">{current.q}</p>
      <div className="quiz-options">
        {current.options.map((opt, i) => {
          const state = picked == null ? "" : i === current.answer ? " quiz-right" : i === picked ? " quiz-wrong" : " quiz-dim";
          return (
            <button key={i} className={`quiz-option${state}`} onClick={() => pick(i)} disabled={picked != null}>
              {opt}{picked != null && i === current.answer ? " ✓" : picked === i ? " ✗" : ""}
            </button>
          );
        })}
      </div>
      {picked != null && (
        <div className="quiz-explain" aria-live="polite">
          <strong>{picked === current.answer ? t.correct : t.wrong}</strong>
          <p>{current.explain}</p>
          <small>{t.source} : {current.source}</small>
          <button className="primary-button" onClick={next}>
            {index + 1 >= round.length ? t.finish : t.next}
          </button>
        </div>
      )}
      <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
    </div>
  );
}

// ---------- Quiz du jour ----------
function DailyQuiz({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const t = L[lang];
  // Jour LOCAL (pas UTC) : la question change à minuit chez l'utilisateur.
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const question = quizQuestions[((dayNumber % quizQuestions.length) + quizQuestions.length) % quizQuestions.length];
  const options = useMemo(() => {
    const order = shuffle(question.options[lang].map((_, i) => i));
    return { order, list: order.map((i) => question.options[lang][i]), answer: order.indexOf(question.answer) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id, lang]);
  // Réponse mémorisée par valeur stable (index d'origine de l'option +
  // id de question), jamais par position dans l'ordre remélangé à chaque
  // visite, sinon la réponse affichée changeait d'un jour à l'autre visite.
  const [state, setState] = useState<{ date: string; days: number; pickedOriginal: number | null; done: boolean }>(() => {
    try {
      const raw = localStorage.getItem("rifq-daily-quiz");
      if (raw) {
        const p = JSON.parse(raw);
        const sameDay = p.date === today && (p.questionId == null || p.questionId === question.id);
        return {
          date: p.date || "",
          days: Number(p.days) || 0,
          pickedOriginal: sameDay && typeof p.pickedOriginal === "number" ? p.pickedOriginal : null,
          // Ancien format (picked = position mélangée, non convertible) :
          // on garde « fait » sans marquer une mauvaise réponse inventée.
          done: sameDay && (typeof p.pickedOriginal === "number" || p.picked != null),
        };
      }
    } catch { /* ignore */ }
    return { date: "", days: 0, pickedOriginal: null, done: false };
  });
  const pickedPos = state.pickedOriginal == null ? null : options.order.indexOf(state.pickedOriginal);
  const pick = (i: number) => {
    if (state.done) return;
    const days = state.date === today ? state.days : state.days + 1;
    const next = { date: today, days, pickedOriginal: options.order[i], questionId: question.id };
    setState({ date: today, days, pickedOriginal: options.order[i], done: true });
    try { localStorage.setItem("rifq-daily-quiz", JSON.stringify(next)); } catch { /* ignore */ }
    if (options.order[i] === question.answer) recordGame("daily", 2, days);
  };
  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{t.games.daily[0]}</span>
        <span>{t.dailyStreak(state.days)}</span>
      </div>
      <p className="quiz-question">{question.q[lang]}</p>
      <div className="quiz-options">
        {options.list.map((opt, i) => {
          const cls = !state.done ? "" : i === options.answer ? " quiz-right" : i === pickedPos ? " quiz-wrong" : " quiz-dim";
          return (
            <button key={i} className={`quiz-option${cls}`} onClick={() => pick(i)} disabled={state.done}>
              {opt}{state.done && i === options.answer ? " ✓" : i === pickedPos && pickedPos !== options.answer ? " ✗" : ""}
            </button>
          );
        })}
      </div>
      {state.done && (
        <div className="quiz-explain" aria-live="polite">
          <strong>{pickedPos === options.answer ? t.correct : t.wrong}</strong>
          <p>{question.explain[lang]}</p>
          <small>{t.source} : {question.source}</small>
          <p className="muted">{t.dailyDone}</p>
        </div>
      )}
      <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
    </div>
  );
}

// ---------- Qui suis-je ? prophètes et compagnons ----------
function WhoAmI({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const t = L[lang];
  const [kind, setKind] = useState<"prophet" | "companion" | "all" | null>(null);
  const [round, setRound] = useState<typeof prophetRiddles>([]);
  const [index, setIndex] = useState(0);
  const [cluesShown, setCluesShown] = useState(1);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const recorded = useRef(false);
  const current = round[index];
  const options = useMemo(() => {
    if (!current) return [];
    const pool = prophetRiddles.filter((p) => p.kind === current.kind && p !== current);
    return shuffle([current, ...shuffle(pool).slice(0, 3)]);
  }, [current]);

  const start = (k: "prophet" | "companion" | "all") => {
    const pool = prophetRiddles.filter((p) => k === "all" || p.kind === k);
    setKind(k);
    setRound(shuffle(pool).slice(0, 8));
    setIndex(0); setCluesShown(1); setPicked(null); setScore(0); setDone(false);
    recorded.current = false;
  };
  const pick = (name: string) => {
    if (picked || !current) return;
    setPicked(name);
    if (name === current.name[lang]) setScore((s) => s + (4 - cluesShown));
  };
  const next = () => {
    if (index + 1 >= round.length) {
      if (!recorded.current) { recorded.current = true; recordGame("who", score, score); }
      setDone(true);
    } else { setIndex(index + 1); setCluesShown(1); setPicked(null); }
  };

  if (!kind) {
    return (
      <div className="soft-card quiz-card">
        <div className="card-title"><strong>{t.games.who[0]}</strong></div>
        <p className="muted">{t.games.who[1]} ({prophetRiddles.length})</p>
        <button className="primary-button quiz-level" onClick={() => start("prophet")}>
          <span>{t.prophets}</span><small>{prophetRiddles.filter((p) => p.kind === "prophet").length}</small>
        </button>
        <button className="primary-button quiz-level" onClick={() => start("companion")}>
          <span>{t.companions}</span><small>{prophetRiddles.filter((p) => p.kind === "companion").length}</small>
        </button>
        <button className="primary-button quiz-level" onClick={() => start("all")}>
          <span>{t.all}</span><small>{prophetRiddles.length}</small>
        </button>
        <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
      </div>
    );
  }
  if (done) return <Result lang={lang} score={score} total={round.length * 3} onAgain={() => start(kind)} onBack={onBack} />;
  if (!current) return null;
  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{t.games.who[0]}</span>
        <span>{t.progress(index + 1, round.length)}</span>
        <span>{t.score(score)}</span>
      </div>
      <div className="ramadan-progress" aria-hidden="true">
        <div style={{ width: `${((index + (picked ? 1 : 0)) / round.length) * 100}%` }} />
      </div>
      {current.clues[lang].slice(0, cluesShown).map((c, i) => (
        <p key={i} className="game-clue"><strong>{t.clue(i + 1)} :</strong> {c}</p>
      ))}
      {!picked && cluesShown < 3 && (
        <button className="primary-button secondary-button" onClick={() => setCluesShown(cluesShown + 1)}>
          <Lightbulb size={16} /> {t.nextClue}
        </button>
      )}
      <div className="quiz-options" style={{ marginTop: 12 }}>
        {options.map((o) => {
          const name = o.name[lang];
          const state = !picked ? "" : name === current.name[lang] ? " quiz-right" : name === picked ? " quiz-wrong" : " quiz-dim";
          return (
            <button key={name} className={`quiz-option${state}`} onClick={() => pick(name)} disabled={!!picked}>
              {name}{picked && name === current.name[lang] ? " ✓" : picked === name ? " ✗" : ""}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="quiz-explain" aria-live="polite">
          <strong>{picked === current.name[lang] ? t.correct : `${t.wrong} ${current.name[lang]}`}</strong>
          <p>{current.story[lang]}</p>
          <small>{t.source} : {current.source}</small>
          <button className="primary-button" onClick={next}>
            {index + 1 >= round.length ? t.finish : t.whoNext}
          </button>
        </div>
      )}
      <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
    </div>
  );
}

// ---------- Memory des noms d'Allah ----------
interface MemoryCard { id: number; pair: number; kind: "name" | "meaning"; label: string; sub?: string }
function Memory({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const t = L[lang];
  const [pairCount, setPairCount] = useState(8);
  const build = (n: number): MemoryCard[] => {
    const chosen = shuffle(allahNames).slice(0, n);
    const cards: MemoryCard[] = [];
    chosen.forEach((nm, i) => {
      cards.push({ id: i * 2, pair: i, kind: "name", label: nm.ar, sub: nm.translit });
      cards.push({ id: i * 2 + 1, pair: i, kind: "meaning", label: nm.meaning[lang] });
    });
    return shuffle(cards);
  };
  const [cards, setCards] = useState<MemoryCard[]>(() => build(8));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [lock, setLock] = useState(false);
  const recorded = useRef(false);
  const totalPairs = cards.length / 2;
  const won = matched.length === totalPairs && totalPairs > 0;

  const restart = (n = pairCount) => {
    setPairCount(n);
    setCards(build(n)); setFlipped([]); setMatched([]); setTries(0); setLock(false);
    recorded.current = false;
  };
  const flip = (card: MemoryCard) => {
    if (lock || flipped.includes(card.id) || matched.includes(card.pair)) return;
    const nextFlipped = [...flipped, card.id];
    setFlipped(nextFlipped);
    if (nextFlipped.length === 2) {
      setTries((n) => n + 1);
      const [a, b] = nextFlipped.map((id) => cards.find((c) => c.id === id)!);
      if (a.pair === b.pair && a.kind !== b.kind) {
        const m = [...matched, a.pair];
        setMatched(m);
        setFlipped([]);
        if (m.length === totalPairs && !recorded.current) {
          recorded.current = true;
          recordGame("memory", totalPairs, totalPairs);
        }
      } else {
        setLock(true);
        setTimeout(() => { setFlipped([]); setLock(false); }, 1100);
      }
    }
  };

  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{t.games.memory[0]}</span>
        <span>{t.pairs(matched.length, totalPairs)}</span>
        <span>{t.tries(tries)}</span>
      </div>
      <p className="muted">{t.memoryIntro} ({allahNames.length})</p>
      <div className="game-chip-row">
        {[6, 8, 10, 12].map((n) => (
          <button key={n} className={`game-chip${pairCount === n ? " game-chip-on" : ""}`} onClick={() => restart(n)}>
            {t.pairsChoice(n)}
          </button>
        ))}
      </div>
      <div className="memory-grid">
        {cards.map((card) => {
          const open = flipped.includes(card.id) || matched.includes(card.pair);
          return (
            <button
              key={card.id}
              className={`memory-card${open ? " memory-open" : ""}${matched.includes(card.pair) ? " memory-matched" : ""}`}
              onClick={() => flip(card)}
              aria-label={open ? card.label : "?"}
            >
              {open ? (
                <>
                  <span className={card.kind === "name" ? "memory-name" : "memory-meaning"}>{card.label}</span>
                  {card.sub && <small>{card.sub}</small>}
                </>
              ) : (
                <span className="memory-back">﷽</span>
              )}
            </button>
          );
        })}
      </div>
      {won && (
        <div className="quiz-explain" aria-live="polite">
          <strong>{t.memoryWin}</strong>
          <p>{t.tries(tries)} · {t.source} : Coran 59:22-24 ; 7:180</p>
        </div>
      )}
      <button className="primary-button" onClick={() => restart()}><RotateCcw size={16} /> {t.again}</button>
      <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
    </div>
  );
}

// ---------- Associe le prophète ----------
function MatchGame({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const t = L[lang];
  const build = () => {
    const chosen = shuffle(matchPairs).slice(0, 6);
    return { chosen, rights: shuffle(chosen) };
  };
  const [state, setState] = useState(build);
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [lastExplain, setLastExplain] = useState<string>("");
  const recorded = useRef(false);
  const won = matched.length === state.chosen.length;

  const restart = () => {
    setState(build()); setSelected(null); setMatched([]); setWrongId(null); setLastExplain("");
    recorded.current = false;
  };
  const tapRight = (id: string) => {
    if (!selected || matched.includes(id)) return;
    if (id === selected) {
      const m = [...matched, id];
      setMatched(m);
      const pair = state.chosen.find((p) => p.id === id)!;
      setLastExplain(`${pair.explain[lang]} (${t.source} : ${pair.source})`);
      setSelected(null);
      if (m.length === state.chosen.length && !recorded.current) {
        recorded.current = true;
        recordGame("match", state.chosen.length, state.chosen.length);
      }
    } else {
      setWrongId(id);
      setTimeout(() => setWrongId(null), 800);
    }
  };
  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{t.games.match[0]}</span>
        <span>{t.pairs(matched.length, state.chosen.length)}</span>
      </div>
      <p className="muted">{t.matchIntro}</p>
      <div className="match-grid">
        <div className="match-col">
          {state.chosen.map((p) => (
            <button
              key={p.id}
              className={`quiz-option${matched.includes(p.id) ? " quiz-right" : selected === p.id ? " game-selected" : ""}`}
              disabled={matched.includes(p.id)}
              onClick={() => setSelected(p.id)}
            >
              {p.left[lang]}{matched.includes(p.id) ? " ✓" : ""}
            </button>
          ))}
        </div>
        <div className="match-col">
          {state.rights.map((p) => (
            <button
              key={p.id}
              className={`quiz-option${matched.includes(p.id) ? " quiz-right" : wrongId === p.id ? " quiz-wrong" : ""}`}
              disabled={matched.includes(p.id)}
              onClick={() => tapRight(p.id)}
            >
              {p.right[lang]}{matched.includes(p.id) ? " ✓" : ""}
            </button>
          ))}
        </div>
      </div>
      {lastExplain && <div className="quiz-explain" aria-live="polite"><p>{lastExplain}</p></div>}
      {won && <div className="quiz-explain"><strong>{t.correct}</strong></div>}
      <button className="primary-button" onClick={restart}><RotateCcw size={16} /> {t.again}</button>
      <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
    </div>
  );
}

// ---------- Ordre (sourates / sira) ----------
interface OrderItem { id: string; label: string; sub?: string; rank: number; explain: string; source: string }
function OrderGame({ lang, title, intro, items, gameId, onBack }: {
  lang: Lang; title: string; intro: string; items: OrderItem[]; gameId: string; onBack: () => void;
}) {
  const t = L[lang];
  const [round, setRound] = useState(() => shuffle(items));
  const [placed, setPlaced] = useState<string[]>([]);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const recorded = useRef(false);
  const sorted = useMemo(() => [...items].sort((a, b) => a.rank - b.rank), [items]);
  const won = placed.length === items.length;

  const restart = () => {
    setRound(shuffle(items)); setPlaced([]); setWrongId(null); setMistakes(0);
    recorded.current = false;
  };
  const tap = (item: OrderItem) => {
    if (placed.includes(item.id)) return;
    if (sorted[placed.length]?.id === item.id) {
      const p = [...placed, item.id];
      setPlaced(p);
      if (p.length === items.length && !recorded.current) {
        recorded.current = true;
        const stars = Math.max(1, items.length - mistakes);
        recordGame(gameId, stars, stars);
      }
    } else {
      setMistakes((m) => m + 1);
      setWrongId(item.id);
      setTimeout(() => setWrongId(null), 800);
    }
  };
  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{title}</span>
        <span>{t.progress(placed.length, items.length)}</span>
      </div>
      <p className="muted">{intro}</p>
      {wrongId && <p className="muted" aria-live="polite">{t.orderWrong}</p>}
      <div className="quiz-options">
        {round.map((item) => {
          const pos = placed.indexOf(item.id);
          return (
            <button
              key={item.id}
              className={`quiz-option${pos >= 0 ? " quiz-right" : wrongId === item.id ? " quiz-wrong" : ""}`}
              disabled={pos >= 0}
              onClick={() => tap(item)}
            >
              {pos >= 0 ? `${pos + 1}. ` : ""}{item.label}{item.sub && pos >= 0 ? ` — ${item.sub}` : ""}
            </button>
          );
        })}
      </div>
      {won && (
        <div className="quiz-explain" aria-live="polite">
          <strong>{t.correct}</strong>
          {sorted.map((item) => (
            <p key={item.id}><strong>{item.label}</strong> — {item.explain} <small>({item.source})</small></p>
          ))}
        </div>
      )}
      <button className="primary-button" onClick={restart}><RotateCcw size={16} /> {t.again}</button>
      <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
    </div>
  );
}

// ---------- Carte des lieux de la sira ----------
function PlacesGame({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const t = L[lang];
  const [round, setRound] = useState(() => shuffle(siraPlaces).slice(0, 8));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const recorded = useRef(false);
  const current = round[index];

  const restart = () => {
    setRound(shuffle(siraPlaces).slice(0, 8));
    setIndex(0); setPicked(null); setScore(0); setDone(false); recorded.current = false;
  };
  const tap = (id: string) => {
    if (picked || !current) return;
    setPicked(id);
    if (id === current.id) setScore((s) => s + 1);
  };
  const next = () => {
    if (index + 1 >= round.length) {
      if (!recorded.current) { recorded.current = true; recordGame("places", score, score); }
      setDone(true);
    } else { setIndex(index + 1); setPicked(null); }
  };
  if (done) return <Result lang={lang} score={score} total={round.length} onAgain={restart} onBack={onBack} />;
  if (!current) return null;
  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{t.games.places[0]}</span>
        <span>{t.progress(index + 1, round.length)}</span>
        <span>{t.score(score)}</span>
      </div>
      <p className="muted">{t.placesIntro}</p>
      <p className="quiz-question">{current.clue[lang]}</p>
      <div className="sira-map" role="group" aria-label={t.games.places[0]}>
        <span className="sira-map-sea">{lang === "ar" ? "البحر الأحمر" : lang === "en" ? "Red Sea" : "Mer Rouge"}</span>
        {siraPlaces.map((place) => {
          const state = !picked ? "" : place.id === current.id ? " sira-pin-right" : place.id === picked ? " sira-pin-wrong" : "";
          return (
            <button
              key={place.id}
              className={`sira-pin${state}`}
              style={{ left: `${place.x}%`, top: `${place.y}%` }}
              onClick={() => tap(place.id)}
              disabled={!!picked}
              aria-label={picked ? place.name[lang] : "?"}
            >
              📍{picked ? <small>{place.name[lang]}</small> : null}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="quiz-explain" aria-live="polite">
          <strong>{picked === current.id ? t.correct : `${t.wrong} ${current.name[lang]}`}</strong>
          <p>{current.story[lang]}</p>
          <small>{t.source} : {current.source}</small>
          <button className="primary-button" onClick={next}>
            {index + 1 >= round.length ? t.finish : t.next}
          </button>
        </div>
      )}
      <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
    </div>
  );
}

// ---------- Défi Ramadan en famille ----------
function RamadanFamily({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const t = L[lang];
  const [day, setDay] = useState<number | null>(null);
  const [doneDays, setDoneDays] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem("rifq-ramadan-family") || "[]"); } catch { return []; }
  });
  // Pool élargi : les questions Ramadan d'abord, puis les autres thèmes
  // en découverte, dans un ordre stable. 30 jours x 3 = 90 questions
  // sans répétition (le pool Ramadan seul, 16 questions, se répétait
  // dès le 6e jour).
  const ramadanPool = useMemo(() => {
    const ramadan = quizQuestions.filter((q) => q.theme === "ramadan");
    const others = quizQuestions.filter((q) => q.theme !== "ramadan");
    return [...ramadan, ...others];
  }, []);
  if (day == null) {
    return (
      <div className="soft-card quiz-card">
        <div className="card-title"><strong>{t.games.ramadan[0]}</strong></div>
        <p className="muted">{t.ramadanIntro} ({doneDays.length}/30 ✓)</p>
        <div className="ramadan-days">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
            <button
              key={d}
              className={`game-chip${doneDays.includes(d) ? " game-chip-on" : ""}`}
              onClick={() => setDay(d)}
            >
              {doneDays.includes(d) ? "✓ " : ""}{d}
            </button>
          ))}
        </div>
        <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
      </div>
    );
  }
  const items: McqItem[] = [0, 1, 2].map((k) => {
    const q = ramadanPool[((day - 1) * 3 + k) % ramadanPool.length];
    return {
      q: q.q[lang], options: q.options[lang], answer: q.answer,
      explain: q.explain[lang], source: q.source,
    };
  });
  return (
    <McqRound
      key={day}
      lang={lang}
      title={`${t.games.ramadan[0]} · ${t.ramadanDay(day)}`}
      items={items}
      gameId={`ramadan-family-${day}`}
      onBack={() => setDay(null)}
      onFinish={() => {
        const next = [...new Set([...doneDays, day])];
        setDoneDays(next);
        try { localStorage.setItem("rifq-ramadan-family", JSON.stringify(next)); } catch { /* ignore */ }
      }}
    />
  );
}

// ---------- Mots mêlés ----------
const FILLER: Record<Lang, string> = {
  fr: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي",
};
function buildWordGrid(word: string, lang: Lang) {
  const size = 9;
  const letters = [...word];
  const vertical = Math.random() < 0.5;
  const maxStart = size - letters.length;
  const startRow = vertical ? Math.floor(Math.random() * (maxStart + 1)) : Math.floor(Math.random() * size);
  const startCol = vertical ? Math.floor(Math.random() * size) : Math.floor(Math.random() * (maxStart + 1));
  const filler = [...FILLER[lang]];
  const grid: string[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => filler[Math.floor(Math.random() * filler.length)]),
  );
  const positions: string[] = [];
  letters.forEach((letter, i) => {
    const r = vertical ? startRow + i : startRow;
    const c = vertical ? startCol : startCol + i;
    grid[r][c] = letter;
    positions.push(`${r}-${c}`);
  });
  return { grid, positions };
}
function WordSearch({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const t = L[lang];
  const [round, setRound] = useState(() => shuffle(wordItems).slice(0, 5));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [found, setFound] = useState(0);
  const [done, setDone] = useState(false);
  const recorded = useRef(false);
  const current = round[index];
  const built = useMemo(
    () => (current ? buildWordGrid(current.word[lang], lang) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current?.id, lang],
  );

  const restart = () => {
    setRound(shuffle(wordItems).slice(0, 5));
    setIndex(0); setSelected([]); setFound(0); setDone(false); recorded.current = false;
  };
  const tap = (pos: string, letter: string) => {
    if (!current || !built) return;
    const word = [...current.word[lang]];
    const expected = word[selected.length];
    if (letter === expected && !selected.includes(pos)) {
      const next = [...selected, pos];
      setSelected(next);
      if (next.length === word.length) {
        const f = found + 1;
        setFound(f);
        setTimeout(() => {
          setSelected([]);
          if (index + 1 >= round.length) {
            if (!recorded.current) { recorded.current = true; recordGame("words", f * 2, f); }
            setDone(true);
          } else setIndex(index + 1);
        }, 700);
      }
    } else {
      setSelected([]);
    }
  };
  if (done) return <Result lang={lang} score={found} total={round.length} onAgain={restart} onBack={onBack} />;
  if (!current || !built) return null;
  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{t.games.words[0]}</span>
        <span>{t.wordsFound(found, round.length)}</span>
      </div>
      <p className="muted">{t.wordsIntro}</p>
      <p className="quiz-question">{t.wordsClue} : {current.clue[lang]}</p>
      <p className="word-progress" aria-live="polite">
        {[...current.word[lang]].map((_, i) => (i < selected.length ? [...current.word[lang]][i] : "·")).join(" ")}
      </p>
      <div className="word-grid" dir={lang === "ar" ? "rtl" : "ltr"}>
        {built.grid.map((row, r) =>
          row.map((letter, c) => {
            const pos = `${r}-${c}`;
            const on = selected.includes(pos);
            return (
              <button
                key={pos}
                className={`word-cell${on ? " word-cell-on" : ""}`}
                onClick={() => tap(pos, letter)}
              >
                {letter}
              </button>
            );
          }),
        )}
      </div>
      <p className="muted">{t.source} : {current.source}</p>
      <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
    </div>
  );
}

// ---------- Hub ----------
export default function Games({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [game, setGame] = useState<GameId>("menu");
  const [progress, setProgress] = useState(() => loadProgress());
  const back = () => { setGame("menu"); setProgress(loadProgress()); };

  if (game === "daily") return <DailyQuiz lang={lang} onBack={back} />;
  if (game === "who") return <WhoAmI lang={lang} onBack={back} />;
  if (game === "memory") return <Memory lang={lang} onBack={back} />;
  if (game === "verse") {
    const items = shuffle(verseItems).slice(0, 10).map((v) => ({
      q: v.text[lang], options: v.options[lang], answer: v.answer,
      explain: v.explain[lang], source: v.source,
    }));
    return <McqRound lang={lang} title={t.games.verse[0]} items={items} gameId="verse" onBack={back} />;
  }
  if (game === "truefalse") {
    const items = shuffle(trueFalseItems).slice(0, 10).map((v) => ({
      q: v.statement[lang],
      options: [t.true, t.false],
      answer: v.answer ? 0 : 1,
      explain: v.explain[lang], source: v.source,
    }));
    return <McqRound lang={lang} title={t.games.truefalse[0]} items={items} gameId="truefalse" onBack={back} />;
  }
  if (game === "match") return <MatchGame lang={lang} onBack={back} />;
  if (game === "surahOrder") {
    const chosen = shuffle(surahInfos).slice(0, 6);
    const items: OrderItem[] = chosen.map((s) => ({
      id: `surah-${s.n}`,
      label: s.name[lang],
      sub: lang === "ar" ? `سورة ${s.n}` : `Surah ${s.n}`,
      rank: s.n,
      explain: lang === "ar" ? `ترتيبها في المصحف ${s.n}` : lang === "en" ? `Number ${s.n} in the mushaf` : `Numéro ${s.n} dans le mushaf`,
      source: "Mushaf de Médine",
    }));
    return <OrderGame lang={lang} title={t.games.surahOrder[0]} intro={t.orderIntroSurah} items={items} gameId="surah-order" onBack={back} />;
  }
  if (game === "siraOrder") {
    const start = Math.floor(Math.random() * Math.max(1, siraEvents.length - 5));
    const chosen = siraEvents.slice(start, start + 6);
    const items: OrderItem[] = chosen.map((e) => ({
      id: e.id, label: e.title[lang], sub: e.when[lang], rank: e.order,
      explain: e.detail[lang], source: e.source,
    }));
    return <OrderGame lang={lang} title={t.games.siraOrder[0]} intro={t.orderIntroSira} items={items} gameId="sira-order" onBack={back} />;
  }
  if (game === "places") return <PlacesGame lang={lang} onBack={back} />;
  if (game === "ramadan") return <RamadanFamily lang={lang} onBack={back} />;
  if (game === "words") return <WordSearch lang={lang} onBack={back} />;

  const menu: [GameId, string][] = [
    ["daily", "daily"], ["who", "who"], ["memory", "memory"], ["verse", "verse"],
    ["truefalse", "truefalse"], ["match", "match"], ["surahOrder", "surahOrder"],
    ["siraOrder", "siraOrder"], ["places", "places"], ["ramadan", "ramadan"], ["words", "words"],
  ];
  return (
    <div className="soft-card quiz-card">
      <div className="card-title">
        <Gamepad2 size={18} />
        <strong>{t.title}</strong>
        <span className="tag">{t.stars(progress.stars)}</span>
      </div>
      <p className="muted">{t.intro}</p>
      {menu.map(([id, key]) => (
        <button key={id} className="primary-button quiz-level" onClick={() => setGame(id)}>
          <span>{t.games[key][0]}</span>
          <small>
            {t.games[key][1]}
            {progress.best[id] ? ` · ${t.best(progress.best[id])}` : ""}
          </small>
        </button>
      ))}
    </div>
  );
}
