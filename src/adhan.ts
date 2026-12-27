// Adhan audible.
// Aucun enregistrement d'adhan libre de droits vérifié n'est embarqué dans
// l'application : l'adhan est prononcé par la synthèse vocale arabe de
// l'appareil (texte exact de l'adhan, phrase par phrase) quand
// l'application est ouverte ou au premier plan. En arrière-plan, Android
// joue le son de la notification programmée à l'heure exacte de la prière
// (voir notifications.ts) ; la lecture complète de l'adhan en arrière-plan
// exigerait un service natif Android dédié.
import type { PrayerName } from "./types";

export const ADHAN_PHRASES = [
  "الله أكبر، الله أكبر",
  "الله أكبر، الله أكبر",
  "أشهد أن لا إله إلا الله",
  "أشهد أن لا إله إلا الله",
  "أشهد أن محمداً رسول الله",
  "أشهد أن محمداً رسول الله",
  "حي على الصلاة",
  "حي على الصلاة",
  "حي على الفلاح",
  "حي على الفلاح",
  "الله أكبر، الله أكبر",
  "لا إله إلا الله",
];

export const FAJR_EXTRA = ["الصلاة خير من النوم", "الصلاة خير من النوم"];

let playing = false;
let onDone: (() => void) | null = null;

export function isAdhanPlaying() {
  return playing;
}

function finish() {
  if (!playing && !onDone) return;
  playing = false;
  const cb = onDone;
  onDone = null;
  try { cb?.(); } catch { /* callback UI */ }
}

export function stopAdhan() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // rien à arrêter
  }
  finish();
}

function arabicVoice(): SpeechSynthesisVoice | null {
  try {
    return window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith("ar")) ?? null;
  } catch {
    return null;
  }
}

/** Vrai si une voix arabe de synthèse est disponible maintenant. Les voix
 * se chargent souvent en différé (voiceschanged) : playAdhan attend cet
 * événement avant de conclure qu'il n'y en a pas. */
export function hasArabicVoice(): boolean {
  return "speechSynthesis" in window && arabicVoice() != null;
}

/**
 * Prononce l'adhan complet en arabe via la synthèse vocale de l'appareil.
 * - done() est appelé à la fin, en cas d'erreur et à l'arrêt manuel, pour
 *   que l'interface remette son bouton à l'état « écouter ».
 * - noVoice() est appelé si aucune voix arabe n'est disponible après
 *   l'attente de voiceschanged (l'adhan est quand même tenté en ar-SA,
 *   certains appareils choisissent alors une voix par défaut).
 * Retourne false seulement si la synthèse vocale est absente.
 */
export function playAdhan(
  prayer?: PrayerName,
  done?: () => void,
  noVoice?: () => void,
): boolean {
  if (!("speechSynthesis" in window)) return false;
  stopAdhan();
  const phrases =
    prayer === "Fajr"
      ? [
          ...ADHAN_PHRASES.slice(0, 10),
          ...FAJR_EXTRA,
          ...ADHAN_PHRASES.slice(10),
        ]
      : ADHAN_PHRASES;
  playing = true;
  onDone = done ?? null;
  let warned = false;
  const speakAll = () => {
    if (!playing) return;
    const voice = arabicVoice();
    if (!voice && !warned) {
      warned = true;
      try { noVoice?.(); } catch { /* callback UI */ }
    }
    phrases.forEach((phrase, index) => {
      const utterance = new SpeechSynthesisUtterance(phrase);
      utterance.lang = "ar-SA";
      if (voice) utterance.voice = voice;
      utterance.rate = 0.72;
      utterance.pitch = 0.9;
      if (index === phrases.length - 1) {
        utterance.onend = finish;
        utterance.onerror = finish;
      } else {
        // Une phrase en erreur ne doit pas laisser l'état « en cours »
        // coincé si la synthèse s'arrête là.
        utterance.onerror = () => {
          if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) finish();
        };
      }
      window.speechSynthesis.speak(utterance);
    });
  };
  // Les voix arrivent souvent après le premier getVoices() (Chrome/Android,
  // Safari) : attendre voiceschanged, avec un délai maximal honnête.
  if (window.speechSynthesis.getVoices().length === 0) {
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      window.speechSynthesis.removeEventListener?.("voiceschanged", start);
      speakAll();
    };
    window.speechSynthesis.addEventListener?.("voiceschanged", start);
    window.setTimeout(start, 1200);
  } else {
    speakAll();
  }
  return true;
}
