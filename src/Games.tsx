import { useMemo, useState } from "react";
import { Gamepad2, Lightbulb, RotateCcw, Trophy } from "lucide-react";
import type { Lang } from "./types";
import { prophetRiddles, allahNames } from "./games-data";

// Jeux Rifq : « Qui suis-je ? » prophètes (indices progressifs) et
// Memory des noms d'Allah (nom + sens). Doux : pas de minuteur,
// pas de classement, explications et sources.
const L = {
  fr: {
    title: "Jeux pour apprendre",
    intro: "Des jeux propres et doux, pour les enfants et les grands, sans minuteur ni pression.",
    who: "🤔 Qui suis-je ?",
    whoDesc: "Devine le prophète avec des indices, du plus difficile au plus facile.",
    memory: "🃏 Memory des noms d'Allah",
    memoryDesc: "Retourne les cartes et associe chaque nom d'Allah à son sens.",
    clue: (i: number) => `Indice ${i}`,
    nextClue: "Indice suivant 💡",
    points: (n: number) => `${n} ⭐`,
    correct: "✓ Bravo, barakallahu fik !",
    wrong: "Pas tout à fait, c'était :",
    source: "Source",
    next: "Prophète suivant",
    finish: "Voir mon résultat",
    result: (n: number, total: number) => `${n} / ${total} ⭐`,
    again: "Rejouer",
    back: "Autres jeux",
    pairs: (n: number, total: number) => `Paires trouvées : ${n} / ${total}`,
    tries: (n: number) => `Essais : ${n}`,
    memoryWin: "🌟 MashaAllah, tu as trouvé toutes les paires !",
    memoryIntro: "Touche deux cartes : un nom d'Allah et son sens. Prends ton temps.",
  },
  en: {
    title: "Games to learn",
    intro: "Clean, gentle games for children and grown-ups, with no timer and no pressure.",
    who: "🤔 Who am I?",
    whoDesc: "Guess the prophet with clues, from hardest to easiest.",
    memory: "🃏 Memory of Allah's names",
    memoryDesc: "Flip the cards and match each name of Allah with its meaning.",
    clue: (i: number) => `Clue ${i}`,
    nextClue: "Next clue 💡",
    points: (n: number) => `${n} ⭐`,
    correct: "✓ Well done, barakallahu fik!",
    wrong: "Not quite, it was:",
    source: "Source",
    next: "Next prophet",
    finish: "See my result",
    result: (n: number, total: number) => `${n} / ${total} ⭐`,
    again: "Play again",
    back: "Other games",
    pairs: (n: number, total: number) => `Pairs found: ${n} / ${total}`,
    tries: (n: number) => `Tries: ${n}`,
    memoryWin: "🌟 MashaAllah, you found all the pairs!",
    memoryIntro: "Tap two cards: a name of Allah and its meaning. Take your time.",
  },
  ar: {
    title: "ألعاب للتعلّم",
    intro: "ألعاب نظيفة ولطيفة للصغار والكبار، بلا مؤقّت ولا ضغط.",
    who: "🤔 من أنا؟",
    whoDesc: "خمّن النبي بالدلائل، من الأصعب إلى الأسهل.",
    memory: "🃏 ذاكرة أسماء الله",
    memoryDesc: "اقلب البطاقات وطابق كل اسم من أسماء الله مع معناه.",
    clue: (i: number) => `الدليل ${i}`,
    nextClue: "الدليل التالي 💡",
    points: (n: number) => `${n} ⭐`,
    correct: "✓ أحسنت، بارك الله فيك!",
    wrong: "ليس تماماً، كان:",
    source: "المصدر",
    next: "النبي التالي",
    finish: "عرض نتيجتي",
    result: (n: number, total: number) => `${n} / ${total} ⭐`,
    again: "العب من جديد",
    back: "ألعاب أخرى",
    pairs: (n: number, total: number) => `الأزواج الموجودة: ${n} / ${total}`,
    tries: (n: number) => `المحاولات: ${n}`,
    memoryWin: "🌟 ما شاء الله، وجدت كل الأزواج!",
    memoryIntro: "المس بطاقتين: اسم من أسماء الله ومعناه. خذ وقتك.",
  },
} as const;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Qui suis-je ? ----------
function WhoAmI({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const t = L[lang];
  const [round, setRound] = useState(() => shuffle(prophetRiddles));
  const [index, setIndex] = useState(0);
  const [cluesShown, setCluesShown] = useState(1);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const current = round[index];
  const options = useMemo(() => {
    if (!current) return [];
    const others = shuffle(prophetRiddles.filter((p) => p !== current)).slice(0, 3);
    return shuffle([current, ...others]);
  }, [current]);

  const restart = () => {
    setRound(shuffle(prophetRiddles));
    setIndex(0); setCluesShown(1); setPicked(null); setScore(0); setDone(false);
  };
  const pick = (name: string) => {
    if (picked) return;
    setPicked(name);
    if (name === current.name[lang]) setScore((s) => s + (4 - cluesShown));
  };
  const next = () => {
    if (index + 1 >= round.length) setDone(true);
    else { setIndex(index + 1); setCluesShown(1); setPicked(null); }
  };

  if (done) {
    return (
      <div className="soft-card quiz-card quiz-result">
        <Trophy size={34} className="gold-icon" />
        <div className="quiz-final-score">{t.result(score, round.length * 3)}</div>
        <p>{lang === "ar" ? "واصل برفق، كل نبي تعرفه محبة جديدة. 🌱" : lang === "en" ? "Keep going gently; every prophet you know is new love. 🌱" : "Continue doucement, chaque prophète connu est un amour nouveau. 🌱"}</p>
        <button className="primary-button" onClick={restart}><RotateCcw size={16} /> {t.again}</button>
        <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
      </div>
    );
  }
  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{t.who}</span>
        <span>{index + 1} / {round.length}</span>
        <span>{t.points(score)}</span>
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
            {index + 1 >= round.length ? t.finish : t.next}
          </button>
        </div>
      )}
    </div>
  );
}

// ---------- Memory des noms d'Allah ----------
interface MemoryCard { id: number; pair: number; kind: "name" | "meaning"; label: string; sub?: string }
function Memory({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const t = L[lang];
  const build = (): MemoryCard[] => {
    const chosen = shuffle(allahNames).slice(0, 8);
    const cards: MemoryCard[] = [];
    chosen.forEach((n, i) => {
      cards.push({ id: i * 2, pair: i, kind: "name", label: n.ar, sub: n.translit });
      cards.push({ id: i * 2 + 1, pair: i, kind: "meaning", label: n.meaning[lang] });
    });
    return shuffle(cards);
  };
  const [cards, setCards] = useState<MemoryCard[]>(build);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [lock, setLock] = useState(false);
  const totalPairs = cards.length / 2;
  const won = matched.length === totalPairs && totalPairs > 0;

  const restart = () => { setCards(build()); setFlipped([]); setMatched([]); setTries(0); setLock(false); };
  const flip = (card: MemoryCard) => {
    if (lock || flipped.includes(card.id) || matched.includes(card.pair)) return;
    const nextFlipped = [...flipped, card.id];
    setFlipped(nextFlipped);
    if (nextFlipped.length === 2) {
      setTries((n) => n + 1);
      const [a, b] = nextFlipped.map((id) => cards.find((c) => c.id === id)!);
      if (a.pair === b.pair && a.kind !== b.kind) {
        setMatched((m) => [...m, a.pair]);
        setFlipped([]);
      } else {
        setLock(true);
        setTimeout(() => { setFlipped([]); setLock(false); }, 1100);
      }
    }
  };

  return (
    <div className="soft-card quiz-card">
      <div className="quiz-head">
        <span>{t.memory}</span>
        <span>{t.pairs(matched.length, totalPairs)}</span>
        <span>{t.tries(tries)}</span>
      </div>
      <p className="muted">{t.memoryIntro}</p>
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
      <button className="primary-button" onClick={restart}><RotateCcw size={16} /> {t.again}</button>
      <button className="primary-button secondary-button" onClick={onBack}>{t.back}</button>
    </div>
  );
}

export default function Games({ lang }: { lang: Lang }) {
  const t = L[lang];
  const [game, setGame] = useState<"menu" | "who" | "memory">("menu");
  if (game === "who") return <WhoAmI lang={lang} onBack={() => setGame("menu")} />;
  if (game === "memory") return <Memory lang={lang} onBack={() => setGame("menu")} />;
  return (
    <div className="soft-card quiz-card">
      <div className="card-title">
        <Gamepad2 size={18} />
        <strong>{t.title}</strong>
      </div>
      <p className="muted">{t.intro}</p>
      <button className="primary-button quiz-level" onClick={() => setGame("who")}>
        <span>{t.who}</span>
        <small>{t.whoDesc}</small>
      </button>
      <button className="primary-button quiz-level" onClick={() => setGame("memory")}>
        <span>{t.memory}</span>
        <small>{t.memoryDesc}</small>
      </button>
    </div>
  );
}
