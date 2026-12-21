// Progression douce des jeux Rifq, gardée sur l'appareil uniquement :
// étoiles gagnées, meilleurs scores, déblocage progressif des
// difficultés, questions déjà vues (pour ne pas répéter tant qu'il
// reste des questions nouvelles). Aucun classement, aucune pression.
const KEY = "rifq-games-progress-v1";

export interface GamesProgress {
  stars: number;
  best: Record<string, number>;
  played: Record<string, number>;
  seenQuiz: string[];
}

const empty = (): GamesProgress => ({ stars: 0, best: {}, played: {}, seenQuiz: [] });

export function loadProgress(): GamesProgress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const p = JSON.parse(raw) as Partial<GamesProgress>;
    return {
      stars: Number(p.stars) || 0,
      best: p.best && typeof p.best === "object" ? p.best : {},
      played: p.played && typeof p.played === "object" ? p.played : {},
      seenQuiz: Array.isArray(p.seenQuiz) ? p.seenQuiz.filter((x) => typeof x === "string") : [],
    };
  } catch {
    return empty();
  }
}

function save(p: GamesProgress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* stockage plein ou bloqué : le jeu continue sans progression */
  }
}

/** Enregistre une partie terminée : étoiles gagnées + meilleur score. */
export function recordGame(gameId: string, starsEarned: number, score: number): GamesProgress {
  const p = loadProgress();
  p.stars += Math.max(0, Math.round(starsEarned));
  p.played[gameId] = (p.played[gameId] || 0) + 1;
  if (score > (p.best[gameId] || 0)) p.best[gameId] = score;
  save(p);
  return p;
}

export function markQuizSeen(ids: string[]) {
  const p = loadProgress();
  const set = new Set(p.seenQuiz);
  ids.forEach((id) => set.add(id));
  p.seenQuiz = [...set];
  save(p);
}

export function resetQuizSeen() {
  const p = loadProgress();
  p.seenQuiz = [];
  save(p);
}

// Déblocage progressif et doux des difficultés :
// niveau 1 toujours ouvert, niveau 2 dès 15 étoiles, niveau 3 dès 40.
export const DIFFICULTY_UNLOCK: Record<number, number> = { 1: 0, 2: 15, 3: 40 };
export const difficultyUnlocked = (difficulty: number, stars: number) =>
  stars >= (DIFFICULTY_UNLOCK[difficulty] ?? 0);

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
