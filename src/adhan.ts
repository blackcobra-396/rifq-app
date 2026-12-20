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

export function isAdhanPlaying() {
  return playing;
}

export function stopAdhan() {
  playing = false;
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // rien à arrêter
  }
}

/**
 * Prononce l'adhan complet en arabe via la synthèse vocale de l'appareil.
 * Retourne false si aucune voix arabe n'est disponible.
 */
export function playAdhan(prayer?: PrayerName): boolean {
  if (!("speechSynthesis" in window)) return false;
  stopAdhan();
  const voices = window.speechSynthesis.getVoices();
  const arabicVoice =
    voices.find((v) => v.lang?.toLowerCase().startsWith("ar")) ?? null;
  const phrases =
    prayer === "Fajr"
      ? [
          ...ADHAN_PHRASES.slice(0, 10),
          ...FAJR_EXTRA,
          ...ADHAN_PHRASES.slice(10),
        ]
      : ADHAN_PHRASES;
  playing = true;
  phrases.forEach((phrase, index) => {
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.lang = "ar-SA";
    if (arabicVoice) utterance.voice = arabicVoice;
    utterance.rate = 0.72;
    utterance.pitch = 0.9;
    if (index === phrases.length - 1) {
      utterance.onend = () => {
        playing = false;
      };
      utterance.onerror = () => {
        playing = false;
      };
    }
    window.speechSynthesis.speak(utterance);
  });
  return true;
}
